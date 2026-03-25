const { query, transaction } = require('../config/database');
const { processPostImage, deleteFile } = require('../middleware/upload');
const { emitToUser } = require('../config/socket');
const AppError = require('../utils/AppError');

// ── Create Post ───────────────────────────────────────────────
exports.createPost = async (req, res, next) => {
  try {
    const { caption, location } = req.body;
    const userId = req.user.id;

    if (!req.files?.length) return next(new AppError('At least one image or video is required.', 400));

    const post = await transaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO posts (user_id, caption, location) VALUES ($1, $2, $3) RETURNING *`,
        [userId, caption || null, location || null]
      );
      const post = rows[0];

      // Process and insert media
      for (let i = 0; i < req.files.length; i++) {
        const file = req.files[i];
        if (file.mimetype.startsWith('image/')) {
          const { url, width, height } = await processPostImage(file.buffer, post.id);
          await client.query(
            `INSERT INTO post_media (post_id, media_url, media_type, width, height, position)
             VALUES ($1, $2, 'image', $3, $4, $5)`,
            [post.id, url, width, height, i]
          );
        } else {
          // Video — save directly for now
          const filename = `${post.id}-${i}.mp4`;
          const url = `/uploads/posts/${filename}`;
          await client.query(
            `INSERT INTO post_media (post_id, media_url, media_type, position)
             VALUES ($1, $2, 'video', $3)`,
            [post.id, url, i]
          );
        }
      }

      // Extract and insert hashtags
      const tags = (caption || '').match(/#(\w+)/g) || [];
      for (const tag of tags) {
        const t = tag.slice(1).toLowerCase();
        const { rows: ht } = await client.query(
          `INSERT INTO hashtags (tag) VALUES ($1)
           ON CONFLICT (tag) DO UPDATE SET tag = EXCLUDED.tag RETURNING id`,
          [t]
        );
        await client.query(
          `INSERT INTO post_hashtags (post_id, hashtag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [post.id, ht[0].id]
        );
      }

      return post;
    });

    // Return full post data
    const { rows } = await query(
      `SELECT p.*, json_agg(pm ORDER BY pm.position) AS media,
              u.username, u.full_name, u.avatar_url, u.is_verified
       FROM posts p
       JOIN users u ON u.id = p.user_id
       JOIN post_media pm ON pm.post_id = p.id
       WHERE p.id = $1
       GROUP BY p.id, u.id`,
      [post.id]
    );

    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
};

// ── Get single post ───────────────────────────────────────────
exports.getPost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const { rows } = await query(
      `SELECT p.*,
              u.username, u.full_name, u.avatar_url, u.is_verified,
              json_agg(DISTINCT pm ORDER BY pm.position) FILTER (WHERE pm.id IS NOT NULL) AS media,
              COALESCE(ps.likes_count,    0) AS likes_count,
              COALESCE(ps.comments_count, 0) AS comments_count,
              COALESCE(ps.saves_count,    0) AS saves_count,
              ${userId ? `
                EXISTS(SELECT 1 FROM likes l WHERE l.post_id = p.id AND l.user_id = $2) AS is_liked,
                EXISTS(SELECT 1 FROM saved_posts s WHERE s.post_id = p.id AND s.user_id = $2) AS is_saved
              ` : 'FALSE AS is_liked, FALSE AS is_saved'}
       FROM posts p
       JOIN users u ON u.id = p.user_id
       LEFT JOIN post_media pm ON pm.post_id = p.id
       LEFT JOIN post_stats ps ON ps.post_id = p.id
       WHERE p.id = $1 AND p.is_deleted = FALSE
       GROUP BY p.id, u.id, ps.likes_count, ps.comments_count, ps.saves_count`,
      userId ? [id, userId] : [id]
    );

    if (!rows.length) return next(new AppError('Post not found.', 404));
    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
};

// ── Delete Post ───────────────────────────────────────────────
exports.deletePost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await query(
      `UPDATE posts SET is_deleted = TRUE WHERE id = $1 AND user_id = $2 RETURNING id`,
      [id, req.user.id]
    );
    if (!rows.length) return next(new AppError('Post not found or not yours.', 404));
    res.json({ success: true, message: 'Post deleted.' });
  } catch (err) { next(err); }
};

// ── Get user posts ────────────────────────────────────────────
exports.getUserPosts = async (req, res, next) => {
  try {
    const { username } = req.params;
    const { page = 1, limit = 12 } = req.query;
    const offset = (page - 1) * limit;
    const viewerId = req.user?.id;

    const { rows: userRows } = await query(
      `SELECT id, is_private FROM users WHERE username = $1 AND is_active = TRUE`,
      [username]
    );
    if (!userRows.length) return next(new AppError('User not found.', 404));
    const targetUser = userRows[0];

    // Check private account
    if (targetUser.is_private && targetUser.id !== viewerId) {
      const { rows: followRows } = await query(
        `SELECT 1 FROM follows WHERE follower_id = $1 AND following_id = $2 AND status = 'accepted'`,
        [viewerId, targetUser.id]
      );
      if (!followRows.length) {
        return res.json({ success: true, data: [], isPrivate: true });
      }
    }

    const { rows } = await query(
      `SELECT p.id, p.caption, p.created_at,
              json_agg(pm ORDER BY pm.position) FILTER (WHERE pm.id IS NOT NULL) AS media,
              COALESCE(ps.likes_count, 0) AS likes_count,
              COALESCE(ps.comments_count, 0) AS comments_count
       FROM posts p
       LEFT JOIN post_media pm ON pm.post_id = p.id
       LEFT JOIN post_stats  ps ON ps.post_id = p.id
       WHERE p.user_id = $1 AND p.is_deleted = FALSE AND p.is_archived = FALSE
       GROUP BY p.id, ps.likes_count, ps.comments_count
       ORDER BY p.created_at DESC
       LIMIT $2 OFFSET $3`,
      [targetUser.id, limit, offset]
    );

    res.json({ success: true, data: rows, page: +page, limit: +limit });
  } catch (err) { next(err); }
};

// ── Update post caption ───────────────────────────────────────
exports.updatePost = async (req, res, next) => {
  try {
    const { id }      = req.params;
    const { caption } = req.body;

    const { rows } = await query(
      `UPDATE posts SET caption = $1, updated_at = NOW()
       WHERE id = $2 AND user_id = $3 AND is_deleted = FALSE
       RETURNING *`,
      [caption, id, req.user.id]
    );
    if (!rows.length) return next(new AppError('Post not found or not yours.', 404));
    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
};
