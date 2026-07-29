const { query, getClient } = require('../config/db');
const logger = require('../utils/logger');

/**
 * Record an inventory movement with ATOMIC transactional integrity.
 *
 * Flow:
 * 1. BEGIN transaction
 * 2. SELECT ... FOR UPDATE locks the product row (prevents concurrent modifications)
 * 3. Validate resulting stock won't go negative
 * 4. Update products.current_stock
 * 5. Insert into inventory_movements (audit trail)
 * 6. COMMIT — or ROLLBACK on any failure
 *
 * The database also has CHECK (current_stock >= 0) as a safety net.
 */
async function recordMovement({ product_id, type, quantity, reference, notes }, userId) {
  const client = await getClient();

  try {
    await client.query('BEGIN');

    // Lock the product row for update — prevents race conditions
    const productResult = await client.query(
      'SELECT id, name, sku, current_stock FROM products WHERE id = $1 FOR UPDATE',
      [product_id]
    );

    if (productResult.rows.length === 0) {
      throw Object.assign(new Error('Product not found'), { statusCode: 404 });
    }

    const product = productResult.rows[0];
    const previousStock = product.current_stock;
    let newStock;

    // Calculate new stock based on movement type
    switch (type) {
      case 'in':
        newStock = previousStock + quantity;
        break;
      case 'out':
        newStock = previousStock - quantity;
        break;
      case 'adjustment':
        // Adjustment sets stock to the exact quantity value
        newStock = quantity;
        break;
      default:
        throw Object.assign(new Error(`Invalid movement type: ${type}`), { statusCode: 400 });
    }

    // Application-level guard: prevent negative stock
    if (newStock < 0) {
      throw Object.assign(
        new Error(
          `Insufficient stock for "${product.name}" (SKU: ${product.sku}). ` +
          `Current stock: ${previousStock}, requested out: ${quantity}. ` +
          `This would result in ${newStock} units.`
        ),
        { statusCode: 400 }
      );
    }

    // Update the product stock
    await client.query(
      'UPDATE products SET current_stock = $1 WHERE id = $2',
      [newStock, product_id]
    );

    // Insert the movement record (audit trail)
    const movementResult = await client.query(
      `INSERT INTO inventory_movements
        (product_id, type, quantity, previous_stock, new_stock, reference, notes, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [product_id, type, quantity, previousStock, newStock, reference || null, notes || null, userId]
    );

    await client.query('COMMIT');

    logger.info(
      `Inventory movement: ${type} ${quantity} units of ${product.sku} — ` +
      `stock ${previousStock} → ${newStock}`
    );

    return {
      movement: movementResult.rows[0],
      product: {
        id: product.id,
        name: product.name,
        sku: product.sku,
        previous_stock: previousStock,
        new_stock: newStock,
      },
    };
  } catch (err) {
    await client.query('ROLLBACK');
    logger.error(`Inventory movement failed — rolled back: ${err.message}`);
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Get movement history with optional product filter and pagination.
 */
async function getMovements({ product_id, type, page = 1, limit = 20 }) {
  let sql = `
    SELECT im.*, p.name AS product_name, p.sku AS product_sku, u.name AS created_by_name
    FROM inventory_movements im
    LEFT JOIN products p ON im.product_id = p.id
    LEFT JOIN users u ON im.created_by = u.id
    WHERE 1=1
  `;
  const params = [];
  let paramIndex = 1;

  if (product_id) {
    sql += ` AND im.product_id = $${paramIndex++}`;
    params.push(product_id);
  }

  if (type) {
    sql += ` AND im.type = $${paramIndex++}`;
    params.push(type);
  }

  // Count
  const countSql = sql.replace(/SELECT im\.\*, .*FROM/, 'SELECT COUNT(*) FROM');
  const countResult = await query(countSql, params);
  const total = parseInt(countResult.rows[0].count, 10);

  // Order and paginate
  sql += ' ORDER BY im.created_at DESC';
  sql += ` LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
  params.push(limit, (page - 1) * limit);

  const result = await query(sql, params);

  return { movements: result.rows, total, page, limit };
}

module.exports = { recordMovement, getMovements };
