const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/postController');
const { protect, optionalAuth } = require('../middleware/auth');
const { uploadPost } = require('../middleware/upload');
const { uploadLimiter } = require('../middleware/rateLimiter');

router.post('/', protect, uploadLimiter,
  (req, res, next) => uploadPost(req, res, (err) => err ? next(err) : next()),
  ctrl.createPost
);
router.get('/:id',              optionalAuth, ctrl.getPost);
router.patch('/:id',            protect, ctrl.updatePost);
router.delete('/:id',           protect, ctrl.deletePost);
router.get('/user/:username',   optionalAuth, ctrl.getUserPosts);

module.exports = router;
