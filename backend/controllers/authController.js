const bcrypt   = require('bcryptjs');
const { query, transaction } = require('../config/database');
const {
  generateAccessToken, generateRefreshToken,
  rotateRefreshToken, revokeRefreshToken, generateSecureToken,
} = require('../utils/tokenService');
const { sendEmail, templates } = require('../utils/emailService');
const AppError = require('../utils/AppError');

// ── Register ──────────────────────────────────────────────────
exports.register = async (req, res, next) => {
  try {
    const { username, email, password, full_name } = req.body;

    const { rows: existing } = await query(
      `SELECT id FROM users WHERE email=$1 OR username=$2 LIMIT 1`,
      [email.toLowerCase(), username.toLowerCase()]
    );
    if (existing.length) return next(new AppError('Email or username already taken.', 409));

    const password_hash = await bcrypt.hash(password, parseInt(process.env.BCRYPT_ROUNDS) || 12);
    const { rows } = await query(
      `INSERT INTO users (username, email, password_hash, full_name, is_verified, email_confirmed)
       VALUES ($1,$2,$3,$4,FALSE,FALSE)
       RETURNING id, username, email, full_name`,
      [username.toLowerCase(), email.toLowerCase(), password_hash, full_name || null]
    );
    const user = rows[0];

    const token     = generateSecureToken();
    const expiresAt = new Date(Date.now() + 24*60*60*1000);
    await query(
      `INSERT INTO email_verifications (user_id, token, expires_at) VALUES ($1,$2,$3)`,
      [user.id, token, expiresAt]
    );

    const verificationUrl = `${process.env.CLIENT_URL}/verify-email?token=${token}`;
    try {
      await sendEmail({ to: user.email, ...templates.verifyEmail(user.username, verificationUrl) });
    } catch(e) { /* email optional in dev */ }

    res.status(201).json({
      success: true,
      message: 'Account created. Please check your email to verify your account.',
      data: { id: user.id, username: user.username, email: user.email },
    });
  } catch(err) { next(err); }
};

// ── Verify Email ───────────────────────────────────────────────
exports.verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.body;
    const { rows } = await query(
      `SELECT * FROM email_verifications WHERE token=$1 AND used_at IS NULL AND expires_at>NOW()`,
      [token]
    );
    if (!rows.length) return next(new AppError('Invalid or expired verification link.', 400));

    await transaction(async (client) => {
      // email_confirmed=TRUE (can log in), is_verified stays FALSE (blue badge = admin only)
      await client.query(`UPDATE users SET email_confirmed=TRUE WHERE id=$1`, [rows[0].user_id]);
      await client.query(`UPDATE email_verifications SET used_at=NOW() WHERE id=$1`, [rows[0].id]);
    });

    res.json({ success: true, message: 'Email verified. You can now log in.' });
  } catch(err) { next(err); }
};

// ── Resend Verification ────────────────────────────────────────
exports.resendVerification = async (req, res, next) => {
  try {
    const { email } = req.body;
    const { rows } = await query(
      `SELECT * FROM users WHERE email=$1 AND email_confirmed=FALSE AND is_active=TRUE`,
      [email.toLowerCase()]
    );
    if (!rows.length) return res.json({ success:true, message:'If that email exists, a new link has been sent.' });

    await query(`DELETE FROM email_verifications WHERE user_id=$1`, [rows[0].id]);
    const token     = generateSecureToken();
    const expiresAt = new Date(Date.now() + 24*60*60*1000);
    await query(`INSERT INTO email_verifications (user_id,token,expires_at) VALUES($1,$2,$3)`,
      [rows[0].id, token, expiresAt]);

    const verificationUrl = `${process.env.CLIENT_URL}/verify-email?token=${token}`;
    await sendEmail({ to: rows[0].email, ...templates.verifyEmail(rows[0].username, verificationUrl) });

    res.json({ success:true, message:'If that email exists, a new link has been sent.' });
  } catch(err) { next(err); }
};

// ── Login ──────────────────────────────────────────────────────
exports.login = async (req, res, next) => {
  try {
    const { identifier, password } = req.body;
    const { rows } = await query(
      `SELECT * FROM users WHERE (email=$1 OR username=$1) AND is_active=TRUE`,
      [identifier.toLowerCase()]
    );
    if (!rows.length) return next(new AppError('Invalid credentials.', 401));

    const user  = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return next(new AppError('Invalid credentials.', 401));

    if (!user.email_confirmed) {
      return next(new AppError('Please verify your email before logging in.', 403));
    }

    const meta = { userAgent: req.headers['user-agent'], ip: req.ip };
    const accessToken  = generateAccessToken(user.id);
    const refreshToken = await generateRefreshToken(user.id, meta);

    res.json({
      success: true,
      data: {
        accessToken, refreshToken,
        user: {
          id: user.id, username: user.username, email: user.email,
          full_name: user.full_name, avatar_url: user.avatar_url,
          is_verified: user.is_verified, email_confirmed: user.email_confirmed, role: user.role,
        },
      },
    });
  } catch(err) { next(err); }
};

// ── Refresh Token ──────────────────────────────────────────────
exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return next(new AppError('Refresh token required.', 400));
    const meta   = { userAgent: req.headers['user-agent'], ip: req.ip };
    const tokens = await rotateRefreshToken(refreshToken, meta);
    res.json({ success:true, data: tokens });
  } catch { next(new AppError('Invalid or expired refresh token.', 401)); }
};

// ── Logout ─────────────────────────────────────────────────────
exports.logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) await revokeRefreshToken(refreshToken);
    res.json({ success:true, message:'Logged out.' });
  } catch(err) { next(err); }
};

// ── Forgot Password ────────────────────────────────────────────
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const { rows } = await query(`SELECT * FROM users WHERE email=$1 AND is_active=TRUE`, [email.toLowerCase()]);
    if (!rows.length) return res.json({ success:true, message:'If that email exists, a reset link has been sent.' });

    await query(`DELETE FROM password_resets WHERE user_id=$1`, [rows[0].id]);
    const token     = generateSecureToken();
    const expiresAt = new Date(Date.now() + 60*60*1000);
    await query(`INSERT INTO password_resets (user_id,token,expires_at) VALUES($1,$2,$3)`, [rows[0].id,token,expiresAt]);

    const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${token}`;
    await sendEmail({ to: rows[0].email, ...templates.resetPassword(rows[0].username, resetUrl) });
    res.json({ success:true, message:'If that email exists, a reset link has been sent.' });
  } catch(err) { next(err); }
};

// ── Reset Password ─────────────────────────────────────────────
exports.resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const { rows } = await query(
      `SELECT * FROM password_resets WHERE token=$1 AND used_at IS NULL AND expires_at>NOW()`, [token]
    );
    if (!rows.length) return next(new AppError('Invalid or expired reset link.', 400));

    const password_hash = await bcrypt.hash(password, parseInt(process.env.BCRYPT_ROUNDS)||12);
    await transaction(async (client) => {
      await client.query(`UPDATE users SET password_hash=$1,updated_at=NOW() WHERE id=$2`, [password_hash, rows[0].user_id]);
      await client.query(`UPDATE password_resets SET used_at=NOW() WHERE id=$1`, [rows[0].id]);
      await client.query(`UPDATE refresh_tokens SET revoked_at=NOW() WHERE user_id=$1`, [rows[0].user_id]);
    });
    res.json({ success:true, message:'Password reset. You can now log in.' });
  } catch(err) { next(err); }
};

// ── Get Me ─────────────────────────────────────────────────────
exports.getMe = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT u.id,u.username,u.email,u.full_name,u.bio,u.avatar_url,u.website,
              u.is_verified,u.email_confirmed,u.is_private,u.role,u.created_at,
              COALESCE(s.posts_count,0) AS posts_count,
              COALESCE(s.followers_count,0) AS followers_count,
              COALESCE(s.following_count,0) AS following_count
       FROM users u LEFT JOIN user_stats s ON s.user_id=u.id
       WHERE u.id=$1`, [req.user.id]
    );
    res.json({ success:true, data: rows[0] });
  } catch(err) { next(err); }
};
