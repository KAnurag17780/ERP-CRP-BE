const productsService = require('../services/products.service');
const { success, created, paginated } = require('../utils/response');

async function getAll(req, res, next) {
  try {
    const { search, category, active, page = 1, limit = 20 } = req.query;
    const result = await productsService.getAll({
      search,
      category,
      active: active !== undefined ? active === 'true' : undefined,
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
    });
    return paginated(res, result.products, result.total, result.page, result.limit);
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const product = await productsService.getById(req.params.id);
    return success(res, product);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const product = await productsService.create(req.body, req.user.id);
    return created(res, product, 'Product created');
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const product = await productsService.update(req.params.id, req.body);
    return success(res, product, 'Product updated');
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await productsService.remove(req.params.id);
    return success(res, null, 'Product deleted');
  } catch (err) {
    next(err);
  }
}

async function getLowStock(req, res, next) {
  try {
    const products = await productsService.getLowStock();
    return success(res, products);
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, getById, create, update, remove, getLowStock };
