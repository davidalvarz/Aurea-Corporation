const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/extraControllers');
const { protect } = require('../middleware/auth');

router.post('/:postId', protect, ctrl.toggleSave);
router.get('/',         protect, ctrl.getSavedPosts);

module.exports = router;
