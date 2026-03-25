const express  = require('express');
const router   = express.Router();
const ctrl     = require('../controllers/extraControllers');
const { protect, optionalAuth } = require('../middleware/auth');
const { uploadAvatar } = require('../middleware/upload');

router.get('/suggestions',  protect, ctrl.getSuggestedUsers);
router.get('/:username',    optionalAuth, ctrl.getProfile);
router.patch('/me/profile', protect, ctrl.updateProfile);
router.patch('/me/avatar',  protect,
  (req, res, next) => uploadAvatar(req, res, (err) => err ? next(err) : next()),
  ctrl.updateAvatar
);

module.exports = router;
