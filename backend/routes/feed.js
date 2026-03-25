const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/feedController');
const { protect, optionalAuth } = require('../middleware/auth');

router.get('/',        protect,      ctrl.getFeed);
router.get('/explore', optionalAuth, ctrl.getExploreFeed);

module.exports = router;
