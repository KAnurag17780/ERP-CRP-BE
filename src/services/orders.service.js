const { query, getClient } = require('../config/db');
const logger = require('../utils/logger');

/**
 * Generate a unique order number.
 */
async function generateOrderNumber() {
  const result = await query('SELECT COUNT(*) FROM orders');
  const count = parseInt(result.rows[0].count, 10) + 1;
  const padded = String(count).padStart(5, '0');
  return `ORD-${padded}`;
}

/**
 * Get all orders with optional filtering and pagination.
 */
async function getAll({ status, contact_id, search, page = 1, limit = 20 }) {
  let sql = `
    SELECT o.*, c.name AS contact_name, c.email AS contact_email
    FROM orders o
    LEFT JOIN contacts c ON o.contact_id = c.id
    WHERE 1=1
  `;
  const params = [];
  let paramIndex = 1;

  if (status) {
    sql += ` AND o.status = $${paramIndex++}`;
    params.push(status);
  }

  if (contact_id) {
    sql += ` AND o.contact_id = $${paramIndex++}`;
    params.push(contact_id);
  }

  if (search) {
    sql += ` AND (o.order_number ILIKE $${paramIndex} OR c.name ILIKE $${paramIndex})`;
    params.push(`%${search}%`);
    paramIndex++;
  }

  const countSql = sql.replace(/SELECT o\.\*, .*FROM/, 'SELECT COUNT(*) FROM');
  const countResult = await query(countSql, params);
  const total = parseInt(countResult.rows[0].count, 10);

  sql += ' ORDER BY o.created_at DESC';
  sql += ` LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
  params.push(limit, (page - 1) * limit);

  const result = await query(sql, params);

  return { orders: result.rows, total, page, limit };
}

/**
 * Get a single order by ID, including its line items.
 */
async function getById(id) {
  const orderResult = await query(
    `SELECT o.*, c.name AS contact_name, c.email AS contact_email
     FROM orders o
     LEFT JOIN contacts c ON o.contact_id = c.id
     WHERE o.id = $1`,
    [id]
  );

  if (orderResult.rows.length === 0) {
    throw Object.assign(new Error('Order not found'), { statusCode: 404 });
  }

  const itemsResult = await query(
    `SELECT oi.*, p.name AS product_name, p.sku AS product_sku
     FROM order_items oi
     LEFT JOIN products p ON oi.product_id = p.id
     WHERE oi.order_id = $1
     ORDER BY oi.created_at`,
    [id]
  );

  return { ...orderResult.rows[0], items: itemsResult.rows };
}

/**
 * Create a new order with line items.
 * Order is created as 'draft' — stock is NOT deducted yet.
 */
async function create({ contact_id, items, notes, tax_rate = 0 }, userId) {
  const client = await getClient();

  try {
    await client.query('BEGIN');

    const orderNumber = await generateOrderNumber();

    // Calculate totals from items
    let subtotal = 0;
    const lineItems = [];

    for (const item of items) {
      // Fetch product price
      const productResult = await client.query(
        'SELECT id, name, unit_price, current_stock FROM products WHERE id = $1',
        [item.product_id]
      );

      if (productResult.rows.length === 0) {
        throw Object.assign(
          new Error(`Product ${item.product_id} not found`),
          { statusCode: 404 }
        );
      }

      const product = productResult.rows[0];
      const unitPrice = item.unit_price || parseFloat(product.unit_price);
      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;

      lineItems.push({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: unitPrice,
        line_total: lineTotal,
      });
    }

    const taxAmount = subtotal * (tax_rate / 100);
    const totalAmount = subtotal + taxAmount;

    // Insert order
    const orderResult = await client.query(
      `INSERT INTO orders (order_number, contact_id, status, subtotal, tax_amount, total_amount, notes, created_by)
       VALUES ($1, $2, 'draft', $3, $4, $5, $6, $7)
       RETURNING *`,
      [orderNumber, contact_id || null, subtotal, taxAmount, totalAmount, notes || null, userId]
    );

    const order = orderResult.rows[0];

    // Insert line items
    for (const item of lineItems) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price, line_total)
         VALUES ($1, $2, $3, $4, $5)`,
        [order.id, item.product_id, item.quantity, item.unit_price, item.line_total]
      );
    }

    await client.query('COMMIT');

    return getById(order.id);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Update order status.
 * When status changes to 'confirmed', inventory is atomically deducted.
 * When status changes to 'cancelled' from 'confirmed', inventory is restored.
 */
async function updateStatus(id, newStatus, userId) {
  const client = await getClient();

  try {
    await client.query('BEGIN');

    // Lock the order
    const orderResult = await client.query(
      'SELECT * FROM orders WHERE id = $1 FOR UPDATE',
      [id]
    );

    if (orderResult.rows.length === 0) {
      throw Object.assign(new Error('Order not found'), { statusCode: 404 });
    }

    const order = orderResult.rows[0];
    const oldStatus = order.status;

    // Validate status transition
    const validTransitions = {
      draft: ['confirmed', 'cancelled'],
      confirmed: ['shipped', 'cancelled'],
      shipped: ['delivered'],
      delivered: [],
      cancelled: [],
    };

    if (!validTransitions[oldStatus]?.includes(newStatus)) {
      throw Object.assign(
        new Error(`Cannot transition order from '${oldStatus}' to '${newStatus}'`),
        { statusCode: 400 }
      );
    }

    // If confirming: deduct inventory
    if (newStatus === 'confirmed' && oldStatus === 'draft') {
      const items = await client.query(
        'SELECT * FROM order_items WHERE order_id = $1',
        [id]
      );

      for (const item of items.rows) {
        // Lock product row
        const productResult = await client.query(
          'SELECT id, name, sku, current_stock FROM products WHERE id = $1 FOR UPDATE',
          [item.product_id]
        );

        const product = productResult.rows[0];
        const newStock = product.current_stock - item.quantity;

        if (newStock < 0) {
          throw Object.assign(
            new Error(
              `Insufficient stock for "${product.name}" (SKU: ${product.sku}). ` +
              `Available: ${product.current_stock}, required: ${item.quantity}.`
            ),
            { statusCode: 400 }
          );
        }

        // Deduct stock
        await client.query(
          'UPDATE products SET current_stock = $1 WHERE id = $2',
          [newStock, product.id]
        );

        // Record inventory movement
        await client.query(
          `INSERT INTO inventory_movements (product_id, type, quantity, previous_stock, new_stock, reference, created_by)
           VALUES ($1, 'out', $2, $3, $4, $5, $6)`,
          [product.id, item.quantity, product.current_stock, newStock, `Order ${order.order_number}`, userId]
        );
      }
    }

    // If cancelling a confirmed order: restore inventory
    if (newStatus === 'cancelled' && oldStatus === 'confirmed') {
      const items = await client.query(
        'SELECT * FROM order_items WHERE order_id = $1',
        [id]
      );

      for (const item of items.rows) {
        const productResult = await client.query(
          'SELECT id, name, sku, current_stock FROM products WHERE id = $1 FOR UPDATE',
          [item.product_id]
        );

        const product = productResult.rows[0];
        const newStock = product.current_stock + item.quantity;

        await client.query(
          'UPDATE products SET current_stock = $1 WHERE id = $2',
          [newStock, product.id]
        );

        await client.query(
          `INSERT INTO inventory_movements (product_id, type, quantity, previous_stock, new_stock, reference, created_by)
           VALUES ($1, 'in', $2, $3, $4, $5, $6)`,
          [product.id, item.quantity, product.current_stock, newStock, `Cancelled Order ${order.order_number}`, userId]
        );
      }
    }

    // Update order status
    await client.query(
      'UPDATE orders SET status = $1 WHERE id = $2',
      [newStatus, id]
    );

    await client.query('COMMIT');

    logger.info(`Order ${order.order_number} status: ${oldStatus} → ${newStatus}`);

    return getById(id);
  } catch (err) {
    await client.query('ROLLBACK');
    logger.error(`Order status update failed — rolled back: ${err.message}`);
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Get dashboard stats.
 */
async function getDashboardStats() {
  const [ordersCount, contactsCount, revenue, lowStock, recentOrders] = await Promise.all([
    query('SELECT COUNT(*) FROM orders'),
    query('SELECT COUNT(*) FROM contacts'),
    query("SELECT COALESCE(SUM(total_amount), 0) AS total FROM orders WHERE status IN ('confirmed', 'shipped', 'delivered')"),
    query('SELECT COUNT(*) FROM products WHERE current_stock <= low_stock_threshold AND is_active = true'),
    query(`
      SELECT o.id, o.order_number, o.status, o.total_amount, o.created_at, c.name AS contact_name
      FROM orders o
      LEFT JOIN contacts c ON o.contact_id = c.id
      ORDER BY o.created_at DESC
      LIMIT 5
    `),
  ]);

  return {
    total_orders: parseInt(ordersCount.rows[0].count, 10),
    total_contacts: parseInt(contactsCount.rows[0].count, 10),
    total_revenue: parseFloat(revenue.rows[0].total),
    low_stock_count: parseInt(lowStock.rows[0].count, 10),
    recent_orders: recentOrders.rows,
  };
}

module.exports = { getAll, getById, create, updateStatus, getDashboardStats };
