const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { unauthorized } = require('../utils/response');

/**
 * JWT authentication middleware.
 * Extracts token from Authorization: Bearer <token> header.
 * Attaches decoded user payload to req.user.
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return unauthorized(res, 'Access denied. No token provided.');
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return unauthorized(res, 'Token expired. Please log in again.');
    }
    if (err.name === 'JsonWebTokenError') {
      return unauthorized(res, 'Invalid token.');
    }
    return unauthorized(res, 'Authentication failed.');
  }
}

module.exports = { authenticate };
