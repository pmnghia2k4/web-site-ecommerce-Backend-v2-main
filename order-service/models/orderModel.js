const db = require('./db');
const generateOrderNumber = require('../functions/orderNumber');

const attachRelations = async (orders) => {
  if (!orders.length) return [];
  const orderIds = orders.map((o) => o.id);
  const placeholders = orderIds.map(() => '?').join(', ');

  const [items, shippingAddresses, shipments] = await Promise.all([
    db.all(
      `SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY created_at ASC`,
      orderIds
    ),
    db.all(`SELECT * FROM shipping_addresses WHERE order_id IN (${placeholders})`, orderIds),
    db.all(`SELECT * FROM shipments WHERE order_id IN (${placeholders})`, orderIds)
  ]);

  return orders.map((order) => ({
    ...order,
    items: items.filter((item) => item.order_id === order.id),
    shipping_address: shippingAddresses.find((addr) => addr.order_id === order.id) || null,
    shipments: shipments.filter((ship) => ship.order_id === order.id)
  }));
};

exports.listOrders = async (filters = {}) => {
  let sql = 'SELECT * FROM orders WHERE 1 = 1';
  const params = [];

  if (filters.user_id) {
    sql += ' AND user_id = ?';
    params.push(filters.user_id);
  }
  if (filters.status) {
    sql += ' AND status = ?';
    params.push(filters.status);
  }
  if (filters.payment_status) {
    sql += ' AND payment_status = ?';
    params.push(filters.payment_status);
  }

  const limit = Number(filters.limit) || 20;
  const page = Number(filters.page) || 1;
  const offset = (page - 1) * limit;

  const rows = await db.all(`${sql} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [
    ...params,
    limit,
    offset
  ]);
  const totalRow = await db.get(
    `SELECT COUNT(*) as total FROM orders WHERE 1 = 1 ${
      filters.user_id ? 'AND user_id = ?' : ''
    }${filters.status ? ' AND status = ?' : ''}${
      filters.payment_status ? ' AND payment_status = ?' : ''
    }`,
    (() => {
      const arr = [];
      if (filters.user_id) arr.push(filters.user_id);
      if (filters.status) arr.push(filters.status);
      if (filters.payment_status) arr.push(filters.payment_status);
      return arr;
    })()
  );

  const enriched = await attachRelations(rows);
  return {
    data: enriched,
    pagination: {
      total: totalRow?.total || 0,
      page,
      limit,
      pages: Math.ceil((totalRow?.total || 0) / limit) || 1
    }
  };
};

exports.getOrderById = async (id) => {
  const order = await db.get('SELECT * FROM orders WHERE id = ?', [id]);
  if (!order) return null;
  const [items, shippingAddress, shipments] = await Promise.all([
    db.all('SELECT * FROM order_items WHERE order_id = ? ORDER BY created_at ASC', [id]),
    db.get('SELECT * FROM shipping_addresses WHERE order_id = ?', [id]),
    db.all('SELECT * FROM shipments WHERE order_id = ?', [id])
  ]);
  return { ...order, items, shipping_address: shippingAddress, shipments };
};

exports.createOrder = async ({ user_id, items, shipping_address, discount_amount = 0, shipping_fee = 0, notes }) => {
  const totalAmount = items.reduce(
    (sum, item) => sum + Number(item.unit_price) * Number(item.quantity),
    0
  );
  const finalAmount = totalAmount - Number(discount_amount || 0) + Number(shipping_fee || 0);
  const now = new Date().toISOString();

  await db.run('BEGIN TRANSACTION');
  try {
    const result = await db.run(
      `INSERT INTO orders
        (order_number, user_id, total_amount, discount_amount, shipping_fee, final_amount, status,
         payment_status, shipping_status, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        generateOrderNumber(),
        user_id,
        Number(totalAmount.toFixed(2)),
        Number(discount_amount || 0),
        Number(shipping_fee || 0),
        Number(finalAmount.toFixed(2)),
        'pending',
        'unpaid',
        'pending',
        notes || null,
        now,
        now
      ]
    );

    const orderId = result.lastID;

    for (const item of items) {
      await db.run(
        `INSERT INTO order_items
          (order_id, product_id, product_name, product_image, quantity, unit_price, discount_percent, total_price)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          item.product_id,
          item.product_name || `Product ${item.product_id}`,
          item.product_image || null,
          Number(item.quantity),
          Number(item.unit_price),
          item.discount_percent ? Number(item.discount_percent) : 0,
          Number((item.unit_price * item.quantity).toFixed(2))
        ]
      );
    }

    if (shipping_address) {
      await db.run(
        `INSERT INTO shipping_addresses
          (order_id, user_id, full_name, phone, address_line1, address_line2, city, state_province, postal_code, country, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          user_id,
          shipping_address.full_name,
          shipping_address.phone,
          shipping_address.address_line1,
          shipping_address.address_line2 || null,
          shipping_address.city,
          shipping_address.state_province || null,
          shipping_address.postal_code,
          shipping_address.country,
          now
        ]
      );
    }

    await db.run('COMMIT');
    return exports.getOrderById(orderId);
  } catch (error) {
    await db.run('ROLLBACK');
    throw error;
  }
};

exports.updateOrderStatus = async (id, statusFields = {}) => {
  const order = await exports.getOrderById(id);
  if (!order) return null;

  const allowed = ['status', 'payment_status', 'shipping_status', 'notes'];
  const updates = [];
  const params = [];

  allowed.forEach((field) => {
    if (typeof statusFields[field] !== 'undefined') {
      updates.push(`${field} = ?`);
      params.push(statusFields[field]);
    }
  });

  if (!updates.length) return order;

  updates.push('updated_at = ?');
  params.push(new Date().toISOString(), id);

  await db.run(`UPDATE orders SET ${updates.join(', ')} WHERE id = ?`, params);
  return exports.getOrderById(id);
};

exports.deleteOrder = async (id) => {
  const result = await db.run('DELETE FROM orders WHERE id = ?', [id]);
  return result.changes > 0;
};


