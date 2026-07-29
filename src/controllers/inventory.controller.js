const inventoryService = require('../services/inventory.service');
const { success, created } = require('../utils/response');

async function recordMovement(req, res, next) {
  try {
    const result = await inventoryService.recordMovement(req.body, req.user.id);
    return created(res, result, 'Inventory movement recorded');
  } catch (err) {
    next(err);
  }
}

async function getMovements(req, res, next) {
  try {
    const { product_id, type, page = 1, limit = 20 } = req.query;
    const result = await inventoryService.getMovements({
      product_id,
      type,
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
    });
    return success(res, result);
  } catch (err) {
    next(err);
  }
}

module.exports = { recordMovement, getMovements };
