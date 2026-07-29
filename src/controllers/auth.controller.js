const authService = require('../services/auth.service');
const { success, created } = require('../utils/response');

async function register(req, res, next) {
  try {
    const result = await authService.register(req.body);
    return created(res, result, 'Registration successful');
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const result = await authService.login(req.body);
    return success(res, result, 'Login successful');
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res, next) {
  try {
    const user = await authService.getProfile(req.user.id);
    return success(res, user);
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, getMe };
