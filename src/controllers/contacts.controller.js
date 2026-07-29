const contactsService = require('../services/contacts.service');
const { success, created, paginated } = require('../utils/response');

async function getAll(req, res, next) {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const result = await contactsService.getAll({
      status,
      search,
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
    });
    return paginated(res, result.contacts, result.total, result.page, result.limit);
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const contact = await contactsService.getById(req.params.id);
    return success(res, contact);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const contact = await contactsService.create(req.body, req.user.id);
    return created(res, contact, 'Contact created');
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const contact = await contactsService.update(req.params.id, req.body);
    return success(res, contact, 'Contact updated');
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await contactsService.remove(req.params.id);
    return success(res, null, 'Contact deleted');
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, getById, create, update, remove };
