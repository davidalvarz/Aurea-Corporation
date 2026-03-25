const { query } = require('../config/database');
const { emitToUser } = require('../config/socket');
const AppError = require('../utils/AppError');

// ── Add comment ───────────────────────────────────────────────
exports.addComment = async (req, res, next) => {
  try {
    const { postId }           = req.params;
    const { content, parent_id } = req.body;
    const userId               = req.user.id;

    const { rows: postRows } = await query(
      `SELECT id, user_id FROM posts WHERE id = $1 AND is_deleted = FALSE`, [postId]
    );
    if (!postRows.length) return next(new AppError('Post not found.', 404));

    const { rows } = await query(
      `INSERT INTO comments (post_id, user_id, content, parent_id)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [postId, userId, content.trim(), parent_id || null]
    );
    const comment = rows[0];

    // Attach user info
    const { rows: full } = await query(
      `SELECT c.*, u.username, u.full_name, u.avatar_url, u.is_verified,
              0 AS likes_count, FALSE AS is_liked
       FROM comments c JOIN users u ON u.id = c.user_id
       WHERE c.id = $1`, [comment.id]
    );

    // Emit live update
    const io = req.app.get('io');
    if (io) io.to(`post:${postId}`).emit('comment:new', full[0]);

    // Notification
    const notifType = parent_id ? 'reply' : 'comment';
    const ownerId   = parent_id
      ? (await query(`SELECT user_id FROM comments WHERE id = $1`, [parent_id])).rows[0]?.user_id
      : postRows[0].user_id;

    if (ownerId && ownerId !== userId) {
      const { rows: notifRows } = await query(
        `INSERT INTO notifications (recipient_id, actor_id, type, post_id, comment_id)
         VALUES ($1,$2,$3,$4,$5) RETURNING *`,
        [ownerId, userId, notifType, postId, comment.id]
      );
      if (io) emitToUser(io, ownerId, 'notification:new', notifRows[0]);
    }

    res.status(201).json({ success: true, data: full[0] });
  } catch (err) { next(err); }
};

// ── Get comments for post ─────────────────────────────────────
exports.getComments = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset  = (page - 1) * limit;
    const userId  = req.user?.id;

    const { rows } = await query(
      `SELECT c.id, c.content, c.created_at, c.parent_id,
              u.id AS user_id, u.username, u.full_name, u.avatar_url, u.is_verified,
              COUNT(DISTINCT l.id) AS likes_count,
              ${userId ? `EXISTS(SELECT 1 FROM likes l2 WHERE l2.comment_id = c.id AND l2.user_id = $4)` : 'FALSE'} AS is_liked,
              (SELECT COUNT(*) FROM comments r WHERE r.parent_id = c.id AND r.is_deleted = FALSE) AS replies_count
       FROM comments c
       JOIN users u ON u.id = c.user_id
       LEFT JOIN likes l ON l.comment_id = c.id
       WHERE c.post_id = $1 AND c.parent_id IS NULL AND c.is_deleted = FALSE
       GROUP BY c.id, u.id
       ORDER BY c.created_at ASC
       LIMIT $2 OFFSET $3`,
      userId ? [postId, limit, offset, userId] : [postId, limit, offset]
    );

    res.json({ success: true, data: rows, page: +page, limit: +limit });
  } catch (err) { next(err); }
};

// ── Get replies for a comment ─────────────────────────────────
exports.getReplies = async (req, res, next) => {
  try {
    const { commentId } = req.params;
    const userId        = req.user?.id;

    const { rows } = await query(
      `SELECT c.id, c.content, c.created_at, c.parent_id,
              u.id AS user_id, u.username, u.full_name, u.avatar_url, u.is_verified,
              COUNT(DISTINCT l.id) AS likes_count,
              ${userId ? `EXISTS(SELECT 1 FROM likes l2 WHERE l2.comment_id = c.id AND l2.user_id = $2)` : 'FALSE'} AS is_liked
       FROM comments c
       JOIN users u ON u.id = c.user_id
       LEFT JOIN likes l ON l.comment_id = c.id
       WHERE c.parent_id = $1 AND c.is_deleted = FALSE
       GROUP BY c.id, u.id
       ORDER BY c.created_at ASC`,
      userId ? [commentId, userId] : [commentId]
    );

    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

// ── Delete comment ────────────────────────────────────────────
exports.deleteComment = async (req, res, next) => {
  try {
    const { commentId } = req.params;
    const { rows } = await query(
      `UPDATE comments SET is_deleted = TRUE
       WHERE id = $1 AND user_id = $2 RETURNING id, post_id`,
      [commentId, req.user.id]
    );
    if (!rows.length) return next(new AppError('Comment not found or not yours.', 404));

    const io = req.app.get('io');
    if (io) io.to(`post:${rows[0].post_id}`).emit('comment:deleted', { commentId });

    res.json({ success: true, message: 'Comment deleted.' });
  } catch (err) { next(err); }
};
