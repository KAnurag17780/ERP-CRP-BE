const config = require('./env');

/**
 * Dynamic CORS configuration.
 * Reads allowed origins from ALLOWED_ORIGINS env var (comma-separated).
 * No hardcoded domains.
 */
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, curl, Postman, server-to-server)
    if (!origin) {
      return callback(null, true);
    }

    if (config.allowedOrigins.length === 0) {
      // If no origins configured, allow all in development
      if (config.isDev) {
        return callback(null, true);
      }
      return callback(new Error('CORS: No allowed origins configured'));
    }

    if (config.allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error(`CORS: Origin ${origin} not allowed`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400, // 24h preflight cache
};

module.exports = corsOptions;
