const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/adminController');
const { protect, restrictTo } = require('../middleware/auth');

const adminOnly = [protect, restrictTo('admin','moderator')];

router.get('/stats',                          ...adminOnly, ctrl.getStats);
router.get('/users',                          ...adminOnly, ctrl.getUsers);
router.patch('/users/:userId/toggle-active',  ...adminOnly, ctrl.toggleUserActive);
router.patch('/users/:userId/role',           protect, restrictTo('admin'), ctrl.setUserRole);
router.get('/verifications',                  ...adminOnly, ctrl.getPendingVerifications);
router.patch('/verifications/:requestId',     ...adminOnly, ctrl.reviewVerification);
router.get('/reports',                        ...adminOnly, ctrl.getReports);
router.delete('/posts/:postId',               ...adminOnly, ctrl.deletePost);

module.exports = router;
