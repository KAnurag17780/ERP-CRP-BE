const config = require('../config/env');
const logger = require('../utils/logger');

/**
 * Global error handling middleware.
 * Must be registered LAST in the middleware chain (4-arg signature).
 * Returns standardized JSON error responses.
 */
function errorHandler(err, req, res, _next) {
  // Log full stack in development
  if (config.isDev) {
    logger.error('Unhandled error:', err.stack || err.message);
  } else {
    logger.error('Unhandled error:', err.message);
  }

  // CORS errors
  if (err.message && err.message.startsWith('CORS:')) {
    return res.status(403).json({
      success: false,
      message: err.message,
    });
  }

  // Zod validation errors
  if (err.name === 'ZodError') {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: err.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      })),
    });
  }

  // PostgreSQL unique constraint violation
  if (err.code === '23505') {
    return res.status(409).json({
      success: false,
      message: 'A record with this value already exists.',
    });
  }

  // PostgreSQL check constraint violation (e.g., stock < 0)
  if (err.code === '23514') {
    return res.status(400).json({
      success: false,
      message: 'Operation violates data constraints. Stock cannot go below zero.',
    });
  }

  // PostgreSQL foreign key violation
  if (err.code === '23503') {
    return res.status(400).json({
      success: false,
      message: 'Referenced record does not exist.',
    });
  }

  // Default server error
  const statusCode = err.statusCode || 500;
  const message = config.isProd ? 'Internal server error' : err.message;

  return res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = errorHandler;
