const db = require('./db');

exports.listCartItems = (userId) =>
  db.all(
    'SELECT * FROM carts WHERE user_id = ? ORDER BY updated_at DESC, created_at DESC',
    [userId]
  );

exports.upsertCartItem = async (userId, payload) => {
  const existing = await db.get('SELECT * FROM carts WHERE user_id = ? AND product_id = ?', [
    userId,
    payload.product_id
  ]);

  const quantity = Number(payload.quantity || 1);
  const price = payload.price ? Number(payload.price) : existing?.price || null;
  const now = new Date().toISOString();

  if (existing) {
    await db.run(
      `UPDATE carts
       SET quantity = ?, price = ?, updated_at = ?
       WHERE id = ?`,
      [quantity, price, now, existing.id]
    );
    return db.get('SELECT * FROM carts WHERE id = ?', [existing.id]);
  }

  const result = await db.run(
    `INSERT INTO carts (user_id, product_id, quantity, price, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, payload.product_id, quantity, price, now, now]
  );

  return db.get('SELECT * FROM carts WHERE id = ?', [result.lastID]);
};

exports.updateQuantity = async (userId, productId, quantity) => {
  const result = await db.run(
    `UPDATE carts SET quantity = ?, updated_at = ? WHERE user_id = ? AND product_id = ?`,
    [Number(quantity), new Date().toISOString(), userId, productId]
  );
  if (!result.changes) return null;
  return db.get('SELECT * FROM carts WHERE user_id = ? AND product_id = ?', [userId, productId]);
};

exports.removeItem = async (userId, productId) => {
  const result = await db.run('DELETE FROM carts WHERE user_id = ? AND product_id = ?', [
    userId,
    productId
  ]);
  return result.changes > 0;
};

exports.clearCart = async (userId) => {
  const result = await db.run('DELETE FROM carts WHERE user_id = ?', [userId]);
  return result.changes > 0;
};


