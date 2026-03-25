const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/extraControllers');
const { protect, restrictTo } = require('../middleware/auth');
const { uploadVerificationDoc } = require('../middleware/upload');

router.post('/request', protect,
  (req, res, next) => uploadVerificationDoc(req, res, (err) => err ? next(err) : next()),
  ctrl.submitVerificationRequest
);
router.get('/pending',              protect, restrictTo('admin','moderator'), ctrl.getPendingRequests);
router.patch('/review/:requestId',  protect, restrictTo('admin','moderator'), ctrl.reviewVerificationRequest);

module.exports = router;
