const logger   = require('../utils/logger');
const AppError = require('../utils/AppError');

const handlePGError = (err) => {
  // Unique constraint violation
  if (err.code === '23505') {
    const field = err.detail?.match(/\((.+)\)/)?.[1] || 'field';
    return new AppError(`${field} already exists.`, 409);
  }
  // Foreign key violation
  if (err.code === '23503') return new AppError('Related resource not found.', 404);
  // Not null violation
  if (err.code === '23502') return new AppError(`Field "${err.column}" is required.`, 400);
  return null;
};

const errorHandler = (err, req, res, next) => {
  let error = err;

  // PostgreSQL errors
  if (err.code && err.code.startsWith('2')) {
    const pgError = handlePGError(err);
    if (pgError) error = pgError;
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError')  error = new AppError('Invalid token.',  401);
  if (err.name === 'TokenExpiredError')  error = new AppError('Token expired.',  401);

  // Multer errors
  if (err.code === 'LIMIT_FILE_SIZE')    error = new AppError('File too large.',  400);
  if (err.code === 'LIMIT_FILE_COUNT')   error = new AppError('Too many files.',  400);

  // Default to 500
  if (!error.isOperational) {
    logger.error('Unexpected error:', err);
    return res.status(500).json({
      success: false,
      message: process.env.NODE_ENV === 'production'
        ? 'Something went wrong.'
        : err.message,
    });
  }

  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message,
  });
};

module.exports = errorHandler;
