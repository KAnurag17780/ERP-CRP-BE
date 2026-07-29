const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const config = require('../config/env');

const SALT_ROUNDS = 12;

/**
 * Register a new user.
 */
async function register({ email, password, name }) {
  // Check if email already exists
  const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    const err = new Error('Email already registered');
    err.statusCode = 409;
    throw err;
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const result = await query(
    `INSERT INTO users (email, password_hash, name)
     VALUES ($1, $2, $3)
     RETURNING id, email, name, role, created_at`,
    [email, passwordHash, name]
  );

  const user = result.rows[0];
  const token = generateToken(user);

  return { user, token };
}

/**
 * Authenticate a user by email and password.
 */
async function login({ email, password }) {
  const result = await query(
    'SELECT id, email, password_hash, name, role, avatar_url FROM users WHERE email = $1',
    [email]
  );

  if (result.rows.length === 0) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  const user = result.rows[0];
  const isMatch = await bcrypt.compare(password, user.password_hash);

  if (!isMatch) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  // Remove password hash from response
  const { password_hash, ...userData } = user;
  const token = generateToken(userData);

  return { user: userData, token };
}

/**
 * Get current user profile.
 */
async function getProfile(userId) {
  const result = await query(
    'SELECT id, email, name, role, avatar_url, created_at FROM users WHERE id = $1',
    [userId]
  );

  if (result.rows.length === 0) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }

  return result.rows[0];
}

/**
 * Generate a JWT token.
 */
function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

module.exports = { register, login, getProfile };
