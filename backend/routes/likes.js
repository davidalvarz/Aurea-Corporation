const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/likeController');
const { protect, optionalAuth } = require('../middleware/auth');

router.post('/post/:postId',         protect,      ctrl.togglePostLike);
router.post('/comment/:commentId',   protect,      ctrl.toggleCommentLike);
router.get('/post/:postId/likers',   optionalAuth, ctrl.getPostLikers);

module.exports = router;
