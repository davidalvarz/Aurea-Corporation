const express = require('express');
const router  = express.Router();
const path    = require('path');
const fs      = require('fs');
const { protect } = require('../middleware/auth');
const { query }   = require('../config/database');
const { uploadPost } = require('../middleware/upload');
const AppError    = require('../utils/AppError');

// Get stories feed
router.get('/', protect, async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT u.id,u.username,u.avatar_url,u.is_verified,
              json_agg(s ORDER BY s.created_at) AS stories,
              EXISTS(
                SELECT 1 FROM story_views sv
                JOIN stories st ON st.id=sv.story_id
                WHERE st.user_id=u.id AND sv.viewer_id=$1
                  AND sv.viewed_at > NOW()-INTERVAL '24 hours'
              ) AS all_viewed
       FROM stories s
       JOIN users u ON u.id=s.user_id
       WHERE s.expires_at > NOW()
         AND s.user_id IN (
           SELECT following_id FROM follows WHERE follower_id=$1 AND status='accepted'
         )
       GROUP BY u.id
       ORDER BY all_viewed ASC, MAX(s.created_at) DESC`,
      [req.user.id]
    );
    res.json({ success:true, data:rows });
  } catch(err) { next(err); }
});

// Create story
router.post('/', protect,
  (req, res, next) => uploadPost(req, res, (err) => err ? next(err) : next()),
  async (req, res, next) => {
    try {
      if (!req.files?.length) return next(new AppError('Media file required.', 400));

      const file     = req.files[0];
      const isVideo  = file.mimetype.startsWith('video/');
      const ext      = isVideo ? '.mp4' : '.webp';
      const filename = `story-${req.user.id}-${Date.now()}${ext}`;
      const dir      = path.join(__dirname, '../uploads/stories');
      fs.mkdirSync(dir, { recursive:true });
      fs.writeFileSync(path.join(dir, filename), file.buffer);

      const mediaUrl  = `/uploads/stories/${filename}`;
      const mediaType = isVideo ? 'video' : 'image';
      const caption   = req.body.caption || null;

      const { rows } = await query(
        `INSERT INTO stories (user_id,media_url,media_type,caption)
         VALUES ($1,$2,$3,$4) RETURNING *`,
        [req.user.id, mediaUrl, mediaType, caption]
      );
      res.status(201).json({ success:true, data:rows[0] });
    } catch(err) { next(err); }
  }
);

// Mark story as viewed
router.post('/:storyId/view', protect, async (req, res, next) => {
  try {
    await query(
      `INSERT INTO story_views (story_id,viewer_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`,
      [req.params.storyId, req.user.id]
    );
    res.json({ success:true });
  } catch(err) { next(err); }
});

module.exports = router;
