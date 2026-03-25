// ============================================================
//  routes/auth.js
// ============================================================
const express    = require('express');
const router     = express.Router();
const ctrl       = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const { body }   = require('express-validator');
const validate   = require('../middleware/validate');

router.post('/register', authLimiter, [
  body('username').trim().isLength({ min: 3, max: 30 }).matches(/^[a-zA-Z0-9_.]+$/),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }).matches(/^(?=.*[A-Z])(?=.*\d)/),
], validate, ctrl.register);

router.post('/login',              authLimiter, ctrl.login);
router.post('/verify-email',       ctrl.verifyEmail);
router.post('/resend-verification',authLimiter, ctrl.resendVerification);
router.post('/refresh-token',      ctrl.refreshToken);
router.post('/logout',             ctrl.logout);
router.post('/forgot-password',    authLimiter, ctrl.forgotPassword);
router.post('/reset-password',     ctrl.resetPassword);
router.get('/me',                  protect, ctrl.getMe);

module.exports = router;
