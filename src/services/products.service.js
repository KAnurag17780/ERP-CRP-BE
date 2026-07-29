const { query } = require('../config/db');

/**
 * Get all products with optional filtering and pagination.
 */
async function getAll({ search, category, active, page = 1, limit = 20 }) {
  let sql = 'SELECT * FROM products WHERE 1=1';
  const params = [];
  let paramIndex = 1;

  if (search) {
    sql += ` AND (name ILIKE $${paramIndex} OR sku ILIKE $${paramIndex} OR description ILIKE $${paramIndex})`;
    params.push(`%${search}%`);
    paramIndex++;
  }

  if (category) {
    sql += ` AND category = $${paramIndex++}`;
    params.push(category);
  }

  if (active !== undefined) {
    sql += ` AND is_active = $${paramIndex++}`;
    params.push(active);
  }

  const countResult = await query(
    sql.replace('SELECT *', 'SELECT COUNT(*)'),
    params
  );
  const total = parseInt(countResult.rows[0].count, 10);

  sql += ' ORDER BY created_at DESC';
  sql += ` LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
  params.push(limit, (page - 1) * limit);

  const result = await query(sql, params);

  return { products: result.rows, total, page, limit };
}

/**
 * Get a single product by ID.
 */
async function getById(id) {
  const result = await query('SELECT * FROM products WHERE id = $1', [id]);
  if (result.rows.length === 0) {
    const err = new Error('Product not found');
    err.statusCode = 404;
    throw err;
  }
  return result.rows[0];
}

/**
 * Create a new product.
 */
async function create({ name, sku, description, unit_price, current_stock, low_stock_threshold, category }, userId) {
  const result = await query(
    `INSERT INTO products (name, sku, description, unit_price, current_stock, low_stock_threshold, category, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [name, sku, description || null, unit_price, current_stock || 0, low_stock_threshold || 10, category || null, userId]
  );
  return result.rows[0];
}

/**
 * Update an existing product.
 */
async function update(id, { name, sku, description, unit_price, low_stock_threshold, category, is_active }) {
  const result = await query(
    `UPDATE products
     SET name = COALESCE($1, name),
         sku = COALESCE($2, sku),
         description = COALESCE($3, description),
         unit_price = COALESCE($4, unit_price),
         low_stock_threshold = COALESCE($5, low_stock_threshold),
         category = COALESCE($6, category),
         is_active = COALESCE($7, is_active)
     WHERE id = $8
     RETURNING *`,
    [name, sku, description, unit_price, low_stock_threshold, category, is_active, id]
  );

  if (result.rows.length === 0) {
    const err = new Error('Product not found');
    err.statusCode = 404;
    throw err;
  }

  return result.rows[0];
}

/**
 * Delete a product.
 */
async function remove(id) {
  const result = await query('DELETE FROM products WHERE id = $1 RETURNING id', [id]);
  if (result.rows.length === 0) {
    const err = new Error('Product not found');
    err.statusCode = 404;
    throw err;
  }
  return result.rows[0];
}

/**
 * Get low-stock products.
 */
async function getLowStock() {
  const result = await query(
    'SELECT * FROM products WHERE current_stock <= low_stock_threshold AND is_active = true ORDER BY current_stock ASC'
  );
  return result.rows;
}

module.exports = { getAll, getById, create, update, remove, getLowStock };
