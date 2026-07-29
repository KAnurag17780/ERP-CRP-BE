const { Pool } = require('pg');
const config = require('./env');
const logger = require('../utils/logger');

/**
 * PostgreSQL connection pool.
 * Reads DATABASE_URL from centralized config.
 * Supports SSL for cloud providers (Neon, Supabase, Aiven).
 */
const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: config.databaseUrl && config.databaseUrl.includes('sslmode=require')
    ? { rejectUnauthorized: false }
    : config.isProd
      ? { rejectUnauthorized: false }
      : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on('error', (err) => {
  logger.error('Unexpected PostgreSQL pool error:', err.message);
});

pool.on('connect', () => {
  logger.info('New client connected to PostgreSQL pool');
});

/**
 * Execute a query against the pool.
 * @param {string} text - SQL query
 * @param {Array} params - Query parameters
 * @returns {Promise<import('pg').QueryResult>}
 */
async function query(text, params) {
  const start = Date.now();
  const result = await pool.query(text, params);
  const duration = Date.now() - start;
  if (config.isDev) {
    logger.debug(`Query executed in ${duration}ms — rows: ${result.rowCount}`);
  }
  return result;
}

/**
 * Get a client from the pool for transactions.
 * IMPORTANT: Always release the client in a finally block.
 * @returns {Promise<import('pg').PoolClient>}
 */
async function getClient() {
  return pool.connect();
}

/**
 * Test the database connection.
 */
async function testConnection() {
  try {
    const result = await query('SELECT NOW()');
    logger.info(`Database connected — server time: ${result.rows[0].now}`);
    return true;
  } catch (err) {
    logger.error('Database connection failed:', err.message);
    return false;
  }
}

module.exports = { query, getClient, testConnection, pool };
