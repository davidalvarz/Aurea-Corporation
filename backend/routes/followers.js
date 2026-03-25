const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/followerController');
const { protect, optionalAuth } = require('../middleware/auth');

router.post('/:userId/toggle',    protect,      ctrl.toggleFollow);
router.post('/:userId/accept',    protect,      ctrl.acceptFollowRequest);
router.post('/:userId/reject',    protect,      ctrl.rejectFollowRequest);
router.get('/requests/pending',   protect,      ctrl.getPendingRequests);
router.get('/:username/followers',optionalAuth, ctrl.getFollowers);
router.get('/:username/following',optionalAuth, ctrl.getFollowing);

module.exports = router;
