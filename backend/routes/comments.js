const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/commentController');
const { protect, optionalAuth } = require('../middleware/auth');

router.post('/:postId',           protect,      ctrl.addComment);
router.get('/:postId',            optionalAuth, ctrl.getComments);
router.get('/replies/:commentId', optionalAuth, ctrl.getReplies);
router.delete('/:commentId',      protect,      ctrl.deleteComment);

module.exports = router;
