const { query, transaction } = require('../config/database');
const { emitToUser }         = require('../config/socket');
const AppError               = require('../utils/AppError');

// ── Toggle like on a post ─────────────────────────────────────
exports.togglePostLike = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const userId     = req.user.id;

    // Verify post exists
    const { rows: postRows } = await query(
      `SELECT id, user_id FROM posts WHERE id = $1 AND is_deleted = FALSE`,
      [postId]
    );
    if (!postRows.length) return next(new AppError('Post not found.', 404));

    const existing = await query(
      `SELECT id FROM likes WHERE user_id = $1 AND post_id = $2`,
      [userId, postId]
    );

    let liked;
    if (existing.rows.length) {
      await query(`DELETE FROM likes WHERE user_id = $1 AND post_id = $2`, [userId, postId]);
      liked = false;
    } else {
      await query(
        `INSERT INTO likes (user_id, post_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [userId, postId]
      );
      liked = true;

      // Notify post owner (not self-notification)
      if (postRows[0].user_id !== userId) {
        const { rows: notifRows } = await query(
          `INSERT INTO notifications (recipient_id, actor_id, type, post_id)
           VALUES ($1, $2, 'like_post', $3) RETURNING *`,
          [postRows[0].user_id, userId, postId]
        );
        const io = req.app.get('io');
        if (io) emitToUser(io, postRows[0].user_id, 'notification:new', notifRows[0]);
      }
    }

    const { rows: countRows } = await query(
      `SELECT COUNT(*) FROM likes WHERE post_id = $1`,
      [postId]
    );

    res.json({ success: true, data: { liked, likes_count: +countRows[0].count } });
  } catch (err) { next(err); }
};

// ── Toggle like on a comment ──────────────────────────────────
exports.toggleCommentLike = async (req, res, next) => {
  try {
    const { commentId } = req.params;
    const userId        = req.user.id;

    const existing = await query(
      `SELECT id FROM likes WHERE user_id = $1 AND comment_id = $2`,
      [userId, commentId]
    );

    let liked;
    if (existing.rows.length) {
      await query(`DELETE FROM likes WHERE user_id = $1 AND comment_id = $2`, [userId, commentId]);
      liked = false;
    } else {
      await query(
        `INSERT INTO likes (user_id, comment_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [userId, commentId]
      );
      liked = true;
    }

    const { rows: countRows } = await query(
      `SELECT COUNT(*) FROM likes WHERE comment_id = $1`,
      [commentId]
    );

    res.json({ success: true, data: { liked, likes_count: +countRows[0].count } });
  } catch (err) { next(err); }
};

// ── Get post likers ───────────────────────────────────────────
exports.getPostLikers = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const { rows } = await query(
      `SELECT u.id, u.username, u.full_name, u.avatar_url, u.is_verified,
              EXISTS(
                SELECT 1 FROM follows f
                WHERE f.follower_id = $3 AND f.following_id = u.id AND f.status = 'accepted'
              ) AS is_following
       FROM likes l
       JOIN users u ON u.id = l.user_id
       WHERE l.post_id = $1
       ORDER BY l.created_at DESC
       LIMIT $2 OFFSET ${offset}`,
      [postId, limit, req.user?.id || '00000000-0000-0000-0000-000000000000']
    );

    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};
