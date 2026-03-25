// ============================================================
//  userController.js
// ============================================================
const { query }        = require('../config/database');
const { processAvatar, deleteFile } = require('../middleware/upload');
const AppError         = require('../utils/AppError');

exports.getProfile = async (req, res, next) => {
  try {
    const { username } = req.params;
    const viewerId     = req.user?.id;

    const { rows } = await query(
      `SELECT u.id, u.username, u.full_name, u.bio, u.avatar_url, u.website,
              u.is_verified, u.is_private, u.created_at,
              COALESCE(s.posts_count,0)     AS posts_count,
              COALESCE(s.followers_count,0) AS followers_count,
              COALESCE(s.following_count,0) AS following_count,
              ${viewerId ? `
                EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=$2 AND f.following_id=u.id AND f.status='accepted') AS is_following,
                EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=$2 AND f.following_id=u.id AND f.status='pending')  AS follow_requested,
                EXISTS(SELECT 1 FROM blocks b  WHERE b.blocker_id=$2 AND b.blocked_id=u.id)                            AS is_blocked
              ` : 'FALSE AS is_following, FALSE AS follow_requested, FALSE AS is_blocked'}
       FROM users u
       LEFT JOIN user_stats s ON s.user_id = u.id
       WHERE u.username = $1 AND u.is_active = TRUE`,
      viewerId ? [username, viewerId] : [username]
    );

    if (!rows.length) return next(new AppError('User not found.', 404));
    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { full_name, bio, website, is_private } = req.body;
    const userId = req.user.id;

    const { rows } = await query(
      `UPDATE users SET
         full_name  = COALESCE($1, full_name),
         bio        = COALESCE($2, bio),
         website    = COALESCE($3, website),
         is_private = COALESCE($4, is_private),
         updated_at = NOW()
       WHERE id = $5
       RETURNING id, username, full_name, bio, website, is_private, avatar_url, is_verified`,
      [full_name || null, bio || null, website || null,
       is_private !== undefined ? is_private : null, userId]
    );
    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
};

exports.updateAvatar = async (req, res, next) => {
  try {
    if (!req.file) return next(new AppError('No image provided.', 400));

    const userId = req.user.id;
    const { rows: old } = await query(`SELECT avatar_url FROM users WHERE id=$1`, [userId]);
    if (old[0]?.avatar_url) deleteFile(old[0].avatar_url);

    const avatarUrl = await processAvatar(req.file.buffer, userId);
    const { rows } = await query(
      `UPDATE users SET avatar_url=$1, updated_at=NOW() WHERE id=$2 RETURNING avatar_url`,
      [avatarUrl, userId]
    );
    res.json({ success: true, data: { avatar_url: rows[0].avatar_url } });
  } catch (err) { next(err); }
};

exports.getSuggestedUsers = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { rows } = await query(
      `SELECT u.id, u.username, u.full_name, u.avatar_url, u.is_verified
       FROM users u
       WHERE u.id != $1
         AND u.is_active = TRUE
         AND u.id NOT IN (SELECT following_id FROM follows WHERE follower_id=$1)
         AND u.id NOT IN (SELECT blocked_id FROM blocks WHERE blocker_id=$1)
       ORDER BY RANDOM()
       LIMIT 10`,
      [userId]
    );
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

// ============================================================
//  notificationController.js
// ============================================================
exports.getNotifications = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const { rows } = await query(
      `SELECT n.*,
              u.username AS actor_username, u.full_name AS actor_name,
              u.avatar_url AS actor_avatar, u.is_verified AS actor_verified,
              pm.media_url AS post_thumbnail
       FROM notifications n
       JOIN users u ON u.id = n.actor_id
       LEFT JOIN posts p ON p.id = n.post_id
       LEFT JOIN LATERAL (
         SELECT media_url FROM post_media WHERE post_id = p.id ORDER BY position LIMIT 1
       ) pm ON TRUE
       WHERE n.recipient_id = $1
       ORDER BY n.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

exports.markAllRead = async (req, res, next) => {
  try {
    await query(
      `UPDATE notifications SET is_read = TRUE WHERE recipient_id = $1 AND is_read = FALSE`,
      [req.user.id]
    );
    res.json({ success: true });
  } catch (err) { next(err); }
};

exports.getUnreadCount = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT COUNT(*) FROM notifications WHERE recipient_id=$1 AND is_read=FALSE`,
      [req.user.id]
    );
    res.json({ success: true, data: { count: +rows[0].count } });
  } catch (err) { next(err); }
};

// ============================================================
//  verificationController.js
// ============================================================
exports.submitVerificationRequest = async (req, res, next) => {
  try {
    const { category, reason } = req.body;
    const userId = req.user.id;

    const existing = await query(
      `SELECT id FROM verification_requests WHERE user_id=$1 AND status='pending'`, [userId]
    );
    if (existing.rows.length) return next(new AppError('You already have a pending verification request.', 409));

    let documentUrl = null;
    if (req.file) {
      documentUrl = `/uploads/verification/${req.file.originalname}`;
    }

    const { rows } = await query(
      `INSERT INTO verification_requests (user_id, category, reason, document_url)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [userId, category, reason, documentUrl]
    );
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
};

exports.getPendingRequests = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT vr.*, u.username, u.full_name, u.avatar_url, u.email
       FROM verification_requests vr
       JOIN users u ON u.id = vr.user_id
       WHERE vr.status = 'pending'
       ORDER BY vr.created_at ASC`
    );
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

exports.reviewVerificationRequest = async (req, res, next) => {
  try {
    const { requestId }     = req.params;
    const { action, note }  = req.body; // action: 'approve' | 'reject'
    const reviewerId        = req.user.id;
    const { sendEmail, templates } = require('../utils/emailService');

    const { rows } = await query(
      `UPDATE verification_requests
       SET status=$1, reviewed_by=$2, reviewed_at=NOW(), rejection_note=$3
       WHERE id=$4 RETURNING *, user_id`,
      [action === 'approve' ? 'approved' : 'rejected', reviewerId, note || null, requestId]
    );
    if (!rows.length) return next(new AppError('Request not found.', 404));

    if (action === 'approve') {
      await query(`UPDATE users SET is_verified=TRUE WHERE id=$1`, [rows[0].user_id]);
      const { rows: userRows } = await query(`SELECT email, username FROM users WHERE id=$1`, [rows[0].user_id]);
      await sendEmail({ to: userRows[0].email, ...templates.verificationApproved(userRows[0].username) });

      const notifType = 'verification_approved';
      await query(
        `INSERT INTO notifications (recipient_id, actor_id, type) VALUES ($1,$1,$2)`,
        [rows[0].user_id, notifType]
      );
    } else {
      const { rows: userRows } = await query(`SELECT email, username FROM users WHERE id=$1`, [rows[0].user_id]);
      await sendEmail({ to: userRows[0].email, ...templates.verificationRejected(userRows[0].username, note) });
    }

    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
};

// ============================================================
//  searchController.js
// ============================================================
exports.search = async (req, res, next) => {
  try {
    const { q, type = 'all' } = req.query;
    if (!q || q.length < 2) return next(new AppError('Search query too short.', 400));

    const term = `%${q.toLowerCase()}%`;
    const results = {};

    if (type === 'all' || type === 'users') {
      const { rows } = await query(
        `SELECT id, username, full_name, avatar_url, is_verified
         FROM users
         WHERE (LOWER(username) LIKE $1 OR LOWER(full_name) LIKE $1) AND is_active=TRUE
         LIMIT 10`, [term]
      );
      results.users = rows;
    }

    if (type === 'all' || type === 'hashtags') {
      const { rows } = await query(
        `SELECT id, tag, post_count FROM hashtags WHERE LOWER(tag) LIKE $1 ORDER BY post_count DESC LIMIT 10`,
        [term]
      );
      results.hashtags = rows;
    }

    res.json({ success: true, data: results });
  } catch (err) { next(err); }
};

// ============================================================
//  saveController.js
// ============================================================
exports.toggleSave = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const userId     = req.user.id;

    const existing = await query(
      `SELECT 1 FROM saved_posts WHERE user_id=$1 AND post_id=$2`, [userId, postId]
    );
    if (existing.rows.length) {
      await query(`DELETE FROM saved_posts WHERE user_id=$1 AND post_id=$2`, [userId, postId]);
      return res.json({ success: true, data: { saved: false } });
    }
    await query(`INSERT INTO saved_posts (user_id, post_id) VALUES ($1,$2)`, [userId, postId]);
    res.json({ success: true, data: { saved: true } });
  } catch (err) { next(err); }
};

exports.getSavedPosts = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 12 } = req.query;
    const offset = (page - 1) * limit;

    const { rows } = await query(
      `SELECT p.id, p.caption, p.created_at,
              json_agg(pm ORDER BY pm.position) FILTER (WHERE pm.id IS NOT NULL) AS media
       FROM saved_posts sp
       JOIN posts p ON p.id = sp.post_id
       LEFT JOIN post_media pm ON pm.post_id = p.id
       WHERE sp.user_id=$1 AND p.is_deleted=FALSE
       GROUP BY p.id
       ORDER BY sp.saved_at DESC LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

module.exports = exports;
