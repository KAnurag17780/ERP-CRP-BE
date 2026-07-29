const ordersService = require('../services/orders.service');
const { success, created } = require('../utils/response');

async function getAll(req, res, next) {
  try {
    const { status, contact_id, search, page = 1, limit = 20 } = req.query;
    const result = await ordersService.getAll({
      status,
      contact_id,
      search,
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
    });
    return success(res, result);
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const order = await ordersService.getById(req.params.id);
    return success(res, order);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const order = await ordersService.create(req.body, req.user.id);
    return created(res, order, 'Order created');
  } catch (err) {
    next(err);
  }
}

async function updateStatus(req, res, next) {
  try {
    const order = await ordersService.updateStatus(req.params.id, req.body.status, req.user.id);
    return success(res, order, 'Order status updated');
  } catch (err) {
    next(err);
  }
}

async function getDashboardStats(req, res, next) {
  try {
    const stats = await ordersService.getDashboardStats();
    return success(res, stats);
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, getById, create, updateStatus, getDashboardStats };
