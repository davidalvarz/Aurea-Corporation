const { query } = require('../config/database');

exports.getFeed = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { page=1, limit=10 } = req.query;
    const offset = (page-1)*limit;

    const { rows } = await query(
      `SELECT p.*,
              u.username,u.full_name,u.avatar_url,u.is_verified,
              json_agg(DISTINCT pm ORDER BY pm.position) FILTER (WHERE pm.id IS NOT NULL) AS media,
              COALESCE(ps.likes_count,0)    AS likes_count,
              COALESCE(ps.comments_count,0) AS comments_count,
              EXISTS(SELECT 1 FROM likes l    WHERE l.post_id=p.id    AND l.user_id=$1) AS is_liked,
              EXISTS(SELECT 1 FROM saved_posts sp WHERE sp.post_id=p.id AND sp.user_id=$1) AS is_saved
       FROM posts p
       JOIN users u ON u.id=p.user_id
       LEFT JOIN post_media pm ON pm.post_id=p.id
       LEFT JOIN post_stats  ps ON ps.post_id=p.id
       WHERE p.is_deleted=FALSE
         AND (
           p.user_id=$1
           OR p.user_id IN (
             SELECT following_id FROM follows
             WHERE follower_id=$1 AND status='accepted'
           )
         )
       GROUP BY p.id,u.id,ps.likes_count,ps.comments_count
       ORDER BY p.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    res.json({ success:true, data:rows, page:+page, limit:+limit, hasMore: rows.length===+limit });
  } catch(err) { next(err); }
};

exports.getExploreFeed = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const { page=1, limit=15 } = req.query;
    const offset = (page-1)*limit;

    let blockedSubquery = '';
    const params = [limit, offset];

    if (userId) {
      blockedSubquery = `AND p.user_id NOT IN (
        SELECT blocked_id FROM blocks WHERE blocker_id=$3
        UNION
        SELECT blocker_id FROM blocks WHERE blocked_id=$3
      )`;
      params.push(userId);
    }

    const { rows } = await query(
      `SELECT p.id, p.caption, p.created_at, p.user_id,
              u.username, u.full_name, u.avatar_url, u.is_verified,
              json_agg(DISTINCT pm ORDER BY pm.position) FILTER (WHERE pm.id IS NOT NULL) AS media,
              COALESCE(ps.likes_count,0)    AS likes_count,
              COALESCE(ps.comments_count,0) AS comments_count
       FROM posts p
       JOIN users u ON u.id=p.user_id
       LEFT JOIN post_media pm ON pm.post_id=p.id
       LEFT JOIN post_stats  ps ON ps.post_id=p.id
       WHERE p.is_deleted=FALSE
         AND u.is_private=FALSE
         AND u.is_active=TRUE
         ${blockedSubquery}
       GROUP BY p.id,u.id,ps.likes_count,ps.comments_count
       ORDER BY (COALESCE(ps.likes_count,0)*2+COALESCE(ps.comments_count,0)) DESC, p.created_at DESC
       LIMIT $1 OFFSET $2`,
      params
    );

    res.json({ success:true, data:rows, page:+page, limit:+limit });
  } catch(err) { next(err); }
};
