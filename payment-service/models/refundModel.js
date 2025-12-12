const db = require('./db');

exports.listRefunds = (filters = {}) => {
  let sql = 'SELECT * FROM refunds WHERE 1 = 1';
  const params = [];

  if (filters.payment_id) {
    sql += ' AND payment_id = ?';
    params.push(filters.payment_id);
  }
  if (filters.order_id) {
    sql += ' AND order_id = ?';
    params.push(filters.order_id);
  }
  if (filters.status) {
    sql += ' AND status = ?';
    params.push(filters.status);
  }

  sql += ' ORDER BY requested_at DESC';
  return db.all(sql, params);
};

exports.findById = (id) => db.get('SELECT * FROM refunds WHERE id = ?', [id]);

exports.createRefund = async (payload) => {
  const result = await db.run(
    `INSERT INTO refunds
      (payment_id, order_id, refund_amount, reason, status, requested_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      Number(payload.payment_id),
      Number(payload.order_id),
      Number(payload.refund_amount),
      payload.reason || null,
      payload.status || 'pending',
      new Date().toISOString()
    ]
  );

  return exports.findById(result.lastID);
};

exports.updateRefund = async (id, payload) => {
  const existing = await exports.findById(id);
  if (!existing) return null;

  await db.run(
    `UPDATE refunds
     SET refund_amount = ?, reason = ?, status = ?, processed_at = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [
      typeof payload.refund_amount !== 'undefined'
        ? Number(payload.refund_amount)
        : existing.refund_amount,
      payload.reason ?? existing.reason,
      payload.status || existing.status,
      payload.status && payload.status !== 'pending' ? new Date().toISOString() : existing.processed_at,
      id
    ]
  );

  return exports.findById(id);
};

exports.deleteRefund = async (id) => {
  const result = await db.run('DELETE FROM refunds WHERE id = ?', [id]);
  return result.changes > 0;
};


