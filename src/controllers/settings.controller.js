const { query } = require('../config/db');
const { success } = require('../utils/response');

async function getSettings(req, res, next) {
  try {
    const result = await query('SELECT * FROM settings LIMIT 1');
    return success(res, result.rows[0] || null);
  } catch (err) {
    next(err);
  }
}

async function updateSettings(req, res, next) {
  try {
    const { company_name, company_email, company_phone, company_address, currency, timezone, tax_rate } = req.body;
    const result = await query(
      `UPDATE settings
       SET company_name = COALESCE($1, company_name),
           company_email = COALESCE($2, company_email),
           company_phone = COALESCE($3, company_phone),
           company_address = COALESCE($4, company_address),
           currency = COALESCE($5, currency),
           timezone = COALESCE($6, timezone),
           tax_rate = COALESCE($7, tax_rate)
       RETURNING *`,
      [company_name, company_email, company_phone, company_address, currency, timezone, tax_rate]
    );
    return success(res, result.rows[0], 'Settings updated');
  } catch (err) {
    next(err);
  }
}

module.exports = { getSettings, updateSettings };
