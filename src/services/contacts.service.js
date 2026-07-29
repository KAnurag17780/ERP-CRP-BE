const { query } = require('../config/db');

/**
 * Get all contacts with optional filtering and pagination.
 */
async function getAll({ status, search, page = 1, limit = 20 }) {
  let sql = 'SELECT * FROM contacts WHERE 1=1';
  const params = [];
  let paramIndex = 1;

  if (status) {
    sql += ` AND status = $${paramIndex++}`;
    params.push(status);
  }

  if (search) {
    sql += ` AND (name ILIKE $${paramIndex} OR email ILIKE $${paramIndex} OR company ILIKE $${paramIndex})`;
    params.push(`%${search}%`);
    paramIndex++;
  }

  // Get total count
  const countResult = await query(
    sql.replace('SELECT *', 'SELECT COUNT(*)'),
    params
  );
  const total = parseInt(countResult.rows[0].count, 10);

  // Add ordering and pagination
  sql += ' ORDER BY created_at DESC';
  sql += ` LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
  params.push(limit, (page - 1) * limit);

  const result = await query(sql, params);

  return { contacts: result.rows, total, page, limit };
}

/**
 * Get a single contact by ID.
 */
async function getById(id) {
  const result = await query('SELECT * FROM contacts WHERE id = $1', [id]);
  if (result.rows.length === 0) {
    const err = new Error('Contact not found');
    err.statusCode = 404;
    throw err;
  }
  return result.rows[0];
}

/**
 * Create a new contact.
 */
async function create({ name, email, phone, company, status, notes }, userId) {
  const result = await query(
    `INSERT INTO contacts (name, email, phone, company, status, notes, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [name, email || null, phone || null, company || null, status || 'lead', notes || null, userId]
  );
  return result.rows[0];
}

/**
 * Update an existing contact.
 */
async function update(id, { name, email, phone, company, status, notes }) {
  const result = await query(
    `UPDATE contacts
     SET name = COALESCE($1, name),
         email = COALESCE($2, email),
         phone = COALESCE($3, phone),
         company = COALESCE($4, company),
         status = COALESCE($5, status),
         notes = COALESCE($6, notes)
     WHERE id = $7
     RETURNING *`,
    [name, email, phone, company, status, notes, id]
  );

  if (result.rows.length === 0) {
    const err = new Error('Contact not found');
    err.statusCode = 404;
    throw err;
  }

  return result.rows[0];
}

/**
 * Delete a contact.
 */
async function remove(id) {
  const result = await query('DELETE FROM contacts WHERE id = $1 RETURNING id', [id]);
  if (result.rows.length === 0) {
    const err = new Error('Contact not found');
    err.statusCode = 404;
    throw err;
  }
  return result.rows[0];
}

module.exports = { getAll, getById, create, update, remove };
