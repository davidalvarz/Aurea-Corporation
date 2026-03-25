const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/messageController');
const { protect } = require('../middleware/auth');

router.get('/',                                  protect, ctrl.getConversations);
router.post('/with/:targetUserId',               protect, ctrl.getOrCreateConversation);
router.get('/:conversationId',                   protect, ctrl.getMessages);
router.post('/:conversationId',                  protect, ctrl.sendMessage);

module.exports = router;
