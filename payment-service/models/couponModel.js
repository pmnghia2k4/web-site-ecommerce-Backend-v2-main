const db = require('./db');
const { generateCouponCode } = require('../functions/id');

const normalizeStatus = (status) => status || 'active';

exports.listCoupons = async (filters = {}) => {
  let sql = 'SELECT * FROM coupons WHERE 1 = 1';
  const params = [];

  if (filters.status) {
    sql += ' AND status = ?';
    params.push(filters.status);
  }
  if (filters.code) {
    sql += ' AND LOWER(code) LIKE LOWER(?)';
    params.push(`%${filters.code}%`);
  }
  if (filters.activeOnly === 'true' || filters.activeOnly === true) {
    sql += " AND status = 'active'";
    sql += ' AND (valid_from IS NULL OR DATE(valid_from) <= DATE("now"))';
    sql += ' AND (valid_until IS NULL OR DATE(valid_until) >= DATE("now"))';
  }

  sql += ' ORDER BY created_at DESC';
  return db.all(sql, params);
};

exports.findById = (id) => db.get('SELECT * FROM coupons WHERE id = ?', [id]);

exports.findByCode = (code) =>
  db.get('SELECT * FROM coupons WHERE LOWER(code) = LOWER(?)', [code]);

exports.createCoupon = async (payload) => {
  const now = new Date().toISOString();
  const code = payload.code || generateCouponCode(payload.prefix || 'SAVE');

  const result = await db.run(
    `INSERT INTO coupons
      (code, description, discount_type, discount_value, min_order_amount, max_discount_amount,
       max_usage, usage_count, valid_from, valid_until, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      code,
      payload.description || null,
      payload.discount_type,
      Number(payload.discount_value),
      payload.min_order_amount ? Number(payload.min_order_amount) : 0,
      payload.max_discount_amount ? Number(payload.max_discount_amount) : null,
      payload.max_usage ? Number(payload.max_usage) : null,
      0,
      payload.valid_from || null,
      payload.valid_until || null,
      normalizeStatus(payload.status),
      now,
      now
    ]
  );

  return exports.findById(result.lastID);
};

exports.updateCoupon = async (id, payload) => {
  const existing = await exports.findById(id);
  if (!existing) return null;

  await db.run(
    `UPDATE coupons
     SET code = ?, description = ?, discount_type = ?, discount_value = ?, min_order_amount = ?,
         max_discount_amount = ?, max_usage = ?, valid_from = ?, valid_until = ?, status = ?, updated_at = ?
     WHERE id = ?`,
    [
      payload.code || existing.code,
      payload.description ?? existing.description,
      payload.discount_type || existing.discount_type,
      typeof payload.discount_value !== 'undefined'
        ? Number(payload.discount_value)
        : existing.discount_value,
      typeof payload.min_order_amount !== 'undefined'
        ? Number(payload.min_order_amount)
        : existing.min_order_amount,
      typeof payload.max_discount_amount !== 'undefined'
        ? Number(payload.max_discount_amount)
        : existing.max_discount_amount,
      typeof payload.max_usage !== 'undefined' ? Number(payload.max_usage) : existing.max_usage,
      payload.valid_from ?? existing.valid_from,
      payload.valid_until ?? existing.valid_until,
      payload.status || existing.status,
      new Date().toISOString(),
      id
    ]
  );

  return exports.findById(id);
};

exports.deleteCoupon = async (id) => {
  const result = await db.run('DELETE FROM coupons WHERE id = ?', [id]);
  return result.changes > 0;
};

exports.incrementUsage = async (couponId) => {
  await db.run(
    'UPDATE coupons SET usage_count = usage_count + 1, updated_at = ? WHERE id = ?',
    [new Date().toISOString(), couponId]
  );
};

exports.validateCoupon = async ({ code, orderAmount = 0 }) => {
  const coupon = await exports.findByCode(code);
  if (!coupon) {
    return { valid: false, reason: 'Mã giảm giá không tồn tại' };
  }
  if (coupon.status !== 'active') {
    return { valid: false, reason: 'Mã giảm giá không còn hiệu lực' };
  }

  const today = new Date();
  if (coupon.valid_from && today < new Date(coupon.valid_from)) {
    return { valid: false, reason: 'Mã giảm giá chưa bắt đầu' };
  }
  if (coupon.valid_until && today > new Date(coupon.valid_until)) {
    return { valid: false, reason: 'Mã giảm giá đã hết hạn' };
  }

  if (coupon.max_usage && coupon.usage_count >= coupon.max_usage) {
    return { valid: false, reason: 'Mã giảm giá đã đạt giới hạn sử dụng' };
  }

  if (orderAmount < coupon.min_order_amount) {
    return { valid: false, reason: 'Không đủ điều kiện giá trị đơn hàng tối thiểu' };
  }

  let discount = 0;
  if (coupon.discount_type === 'percentage') {
    discount = (orderAmount * coupon.discount_value) / 100;
  } else {
    discount = coupon.discount_value;
  }
  if (coupon.max_discount_amount && discount > coupon.max_discount_amount) {
    discount = coupon.max_discount_amount;
  }

  return {
    valid: true,
    coupon,
    discountAmount: Number(discount.toFixed(2))
  };
};


