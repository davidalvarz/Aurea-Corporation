const { query }      = require('../config/database');
const { emitToUser } = require('../config/socket');
const { sendEmail, templates } = require('../utils/emailService');
const AppError       = require('../utils/AppError');

exports.toggleFollow = async (req, res, next) => {
  try {
    const followerId  = req.user.id;
    const { userId: followingId } = req.params;
    if (followerId === followingId) return next(new AppError("You can't follow yourself.", 400));

    const { rows: targetRows } = await query(
      `SELECT id,is_private,username,email FROM users WHERE id=$1 AND is_active=TRUE`, [followingId]
    );
    if (!targetRows.length) return next(new AppError('User not found.', 404));

    const existing = await query(
      `SELECT * FROM follows WHERE follower_id=$1 AND following_id=$2`, [followerId, followingId]
    );

    let status;
    if (existing.rows.length) {
      await query(`DELETE FROM follows WHERE follower_id=$1 AND following_id=$2`, [followerId, followingId]);
      // Remove any pending follow_request notification
      await query(
        `DELETE FROM notifications WHERE actor_id=$1 AND recipient_id=$2 AND type IN ('follow','follow_request')`,
        [followerId, followingId]
      );
      status = 'unfollowed';
    } else {
      const followStatus = targetRows[0].is_private ? 'pending' : 'accepted';
      await query(
        `INSERT INTO follows (follower_id,following_id,status) VALUES($1,$2,$3) ON CONFLICT DO NOTHING`,
        [followerId, followingId, followStatus]
      );
      status = followStatus === 'pending' ? 'requested' : 'following';

      const notifType = followStatus === 'pending' ? 'follow_request' : 'follow';
      const { rows: notifRows } = await query(
        `INSERT INTO notifications (recipient_id,actor_id,type) VALUES($1,$2,$3) RETURNING *`,
        [followingId, followerId, notifType]
      );
      const io = req.app.get('io');
      if (io) emitToUser(io, followingId, 'notification:new', notifRows[0]);
    }

    res.json({ success: true, data: { status } });
  } catch(err) { next(err); }
};

exports.acceptFollowRequest = async (req, res, next) => {
  try {
    const userId               = req.user.id;
    const { userId: followerId } = req.params;

    const { rows } = await query(
      `UPDATE follows SET status='accepted'
       WHERE follower_id=$1 AND following_id=$2 AND status='pending' RETURNING *`,
      [followerId, userId]
    );
    if (!rows.length) return next(new AppError('Follow request not found.', 404));

    const { rows: n } = await query(
      `INSERT INTO notifications (recipient_id,actor_id,type) VALUES($1,$2,'follow_accepted') RETURNING *`,
      [followerId, userId]
    );
    const io = req.app.get('io');
    if (io) emitToUser(io, followerId, 'notification:new', n[0]);

    res.json({ success: true, message: 'Follow request accepted.' });
  } catch(err) { next(err); }
};

exports.rejectFollowRequest = async (req, res, next) => {
  try {
    const userId               = req.user.id;
    const { userId: followerId } = req.params;
    await query(
      `DELETE FROM follows WHERE follower_id=$1 AND following_id=$2 AND status='pending'`,
      [followerId, userId]
    );
    res.json({ success: true, message: 'Follow request rejected.' });
  } catch(err) { next(err); }
};

// Get pending follow requests for the current user
exports.getPendingRequests = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { rows } = await query(
      `SELECT u.id,u.username,u.full_name,u.avatar_url,u.is_verified,f.created_at
       FROM follows f
       JOIN users u ON u.id=f.follower_id
       WHERE f.following_id=$1 AND f.status='pending'
       ORDER BY f.created_at DESC`,
      [userId]
    );
    res.json({ success: true, data: rows });
  } catch(err) { next(err); }
};

exports.getFollowers = async (req, res, next) => {
  try {
    const { username } = req.params;
    const { page=1, limit=20 } = req.query;
    const offset  = (page-1)*limit;
    const viewerId = req.user?.id;

    const { rows: u } = await query(`SELECT id FROM users WHERE username=$1`, [username]);
    if (!u.length) return next(new AppError('User not found.', 404));

    const { rows } = await query(
      `SELECT u.id,u.username,u.full_name,u.avatar_url,u.is_verified,
              ${viewerId ? `EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=$4 AND f.following_id=u.id AND f.status='accepted')` : 'FALSE'} AS is_following
       FROM follows f JOIN users u ON u.id=f.follower_id
       WHERE f.following_id=$1 AND f.status='accepted'
       ORDER BY f.created_at DESC LIMIT $2 OFFSET $3`,
      viewerId ? [u[0].id,limit,offset,viewerId] : [u[0].id,limit,offset]
    );
    res.json({ success: true, data: rows });
  } catch(err) { next(err); }
};

exports.getFollowing = async (req, res, next) => {
  try {
    const { username } = req.params;
    const { page=1, limit=20 } = req.query;
    const offset  = (page-1)*limit;
    const viewerId = req.user?.id;

    const { rows: u } = await query(`SELECT id FROM users WHERE username=$1`, [username]);
    if (!u.length) return next(new AppError('User not found.', 404));

    const { rows } = await query(
      `SELECT u.id,u.username,u.full_name,u.avatar_url,u.is_verified,
              ${viewerId ? `EXISTS(SELECT 1 FROM follows f2 WHERE f2.follower_id=$4 AND f2.following_id=u.id AND f2.status='accepted')` : 'FALSE'} AS is_following
       FROM follows f JOIN users u ON u.id=f.following_id
       WHERE f.follower_id=$1 AND f.status='accepted'
       ORDER BY f.created_at DESC LIMIT $2 OFFSET $3`,
      viewerId ? [u[0].id,limit,offset,viewerId] : [u[0].id,limit,offset]
    );
    res.json({ success: true, data: rows });
  } catch(err) { next(err); }
};
