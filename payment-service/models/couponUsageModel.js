const db = require('./db');

exports.listUsage = (filters = {}) => {
  let sql = `SELECT cu.*, c.code
             FROM coupon_usage cu
             INNER JOIN coupons c ON cu.coupon_id = c.id
             WHERE 1 = 1`;
  const params = [];

  if (filters.coupon_id) {
    sql += ' AND cu.coupon_id = ?';
    params.push(filters.coupon_id);
  }
  if (filters.user_id) {
    sql += ' AND cu.user_id = ?';
    params.push(filters.user_id);
  }
  if (filters.order_id) {
    sql += ' AND cu.order_id = ?';
    params.push(filters.order_id);
  }

  sql += ' ORDER BY cu.used_at DESC';
  return db.all(sql, params);
};

exports.recordUsage = async ({ coupon_id, user_id, order_id, discount_amount }) => {
  const result = await db.run(
    `INSERT INTO coupon_usage (coupon_id, user_id, order_id, discount_amount, used_at)
     VALUES (?, ?, ?, ?, ?)`,
    [coupon_id, user_id, order_id || null, discount_amount || null, new Date().toISOString()]
  );

  return db.get('SELECT * FROM coupon_usage WHERE id = ?', [result.lastID]);
};


