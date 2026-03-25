const jwt    = require('jsonwebtoken');
const crypto = require('crypto');
const { query } = require('../config/database');

/**
 * Generate a short-lived access token.
 */
const generateAccessToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
  });

/**
 * Generate a refresh token and persist it in the DB.
 */
const generateRefreshToken = async (userId, meta = {}) => {
  const token     = crypto.randomBytes(64).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  await query(
    `INSERT INTO refresh_tokens (user_id, token, expires_at, user_agent, ip_address)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, token, expiresAt, meta.userAgent || null, meta.ip || null]
  );
  return token;
};

/**
 * Verify and rotate refresh token.
 * Returns new { accessToken, refreshToken } or throws.
 */
const rotateRefreshToken = async (oldToken, meta = {}) => {
  const { rows } = await query(
    `SELECT * FROM refresh_tokens
     WHERE token = $1 AND revoked_at IS NULL AND expires_at > NOW()`,
    [oldToken]
  );
  if (!rows.length) throw new Error('Invalid or expired refresh token');

  const { id: tokenId, user_id: userId } = rows[0];

  // Revoke old token
  await query(`UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = $1`, [tokenId]);

  const accessToken  = generateAccessToken(userId);
  const refreshToken = await generateRefreshToken(userId, meta);

  return { accessToken, refreshToken, userId };
};

/**
 * Revoke a specific refresh token (logout).
 */
const revokeRefreshToken = async (token) => {
  await query(
    `UPDATE refresh_tokens SET revoked_at = NOW() WHERE token = $1`,
    [token]
  );
};

/**
 * Revoke all refresh tokens for a user (logout all devices).
 */
const revokeAllUserTokens = async (userId) => {
  await query(
    `UPDATE refresh_tokens SET revoked_at = NOW()
     WHERE user_id = $1 AND revoked_at IS NULL`,
    [userId]
  );
};

/**
 * Generate a secure random email verification / password-reset token.
 */
const generateSecureToken = () => crypto.randomBytes(32).toString('hex');

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
  revokeAllUserTokens,
  generateSecureToken,
};
