const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/feedController');
const { optionalAuth } = require('../middleware/auth');

router.get('/', optionalAuth, ctrl.getExploreFeed);

module.exports = router;
