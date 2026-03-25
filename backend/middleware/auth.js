const jwt       = require('jsonwebtoken');
const { query } = require('../config/database');
const AppError  = require('../utils/AppError');

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer '))
      return next(new AppError('Access denied. No token provided.', 401));

    const token = authHeader.split(' ')[1];
    let decoded;
    try { decoded = jwt.verify(token, process.env.JWT_SECRET); }
    catch(err) {
      if (err.name === 'TokenExpiredError') return next(new AppError('Token expired.', 401));
      return next(new AppError('Invalid token.', 401));
    }

    const { rows } = await query(
      `SELECT id,username,email,is_verified,email_confirmed,is_active,role FROM users WHERE id=$1`,
      [decoded.id]
    );
    if (!rows.length)       return next(new AppError('User not found.', 401));
    if (!rows[0].is_active) return next(new AppError('Account suspended.', 403));

    req.user = rows[0];
    next();
  } catch(err) { next(err); }
};

const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) return next();
    const token   = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const { rows } = await query(
      `SELECT id,username,email,is_verified,email_confirmed,is_active,role FROM users WHERE id=$1`,
      [decoded.id]
    );
    if (rows.length && rows[0].is_active) req.user = rows[0];
    next();
  } catch { next(); }
};

const requireVerified = (req, res, next) => {
  if (!req.user?.email_confirmed)
    return next(new AppError('Please verify your email address first.', 403));
  next();
};

const restrictTo = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role))
    return next(new AppError('You do not have permission.', 403));
  next();
};

module.exports = { protect, optionalAuth, requireVerified, restrictTo };
