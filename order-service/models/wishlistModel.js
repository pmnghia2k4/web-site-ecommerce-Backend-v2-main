const db = require('./db');

exports.listWishlists = (userId) =>
  db.all('SELECT * FROM wishlists WHERE user_id = ? ORDER BY created_at DESC', [userId]);

exports.addToWishlist = async (userId, productId) => {
  try {
    const result = await db.run(
      'INSERT INTO wishlists (user_id, product_id, created_at) VALUES (?, ?, ?)',
      [userId, productId, new Date().toISOString()]
    );
    return db.get('SELECT * FROM wishlists WHERE id = ?', [result.lastID]);
  } catch (error) {
    if (error.message.includes('UNIQUE')) {
      return db.get('SELECT * FROM wishlists WHERE user_id = ? AND product_id = ?', [
        userId,
        productId
      ]);
    }
    throw error;
  }
};

exports.removeFromWishlist = async (userId, productId) => {
  const result = await db.run('DELETE FROM wishlists WHERE user_id = ? AND product_id = ?', [
    userId,
    productId
  ]);
  return result.changes > 0;
};


