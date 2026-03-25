const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/extraControllers');
const { optionalAuth } = require('../middleware/auth');

router.get('/', optionalAuth, ctrl.search);

module.exports = router;
