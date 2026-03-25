const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/extraControllers');
const { protect } = require('../middleware/auth');

router.get('/',          protect, ctrl.getNotifications);
router.get('/unread',    protect, ctrl.getUnreadCount);
router.patch('/read-all',protect, ctrl.markAllRead);

module.exports = router;
