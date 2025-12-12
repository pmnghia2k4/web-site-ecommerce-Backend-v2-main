const db = require('./db');

const refreshProductAggregates = async (productId) => {
  const stats = await db.get(
    `SELECT COUNT(*) as total, AVG(rating) as average
     FROM product_reviews
     WHERE product_id = ? AND status = 'approved'`,
    [productId]
  );

  await db.run(
    `UPDATE products
     SET rating = ?, review_count = ?
     WHERE id = ?`,
    [stats?.average || 0, stats?.total || 0, productId]
  );
};

exports.getReviewsByProduct = (productId, status) => {
  let clause = '';
  const params = [productId];
  if (status) {
    clause = ' AND status = ?';
    params.push(status);
  }

  return db.all(
    `SELECT * FROM product_reviews
     WHERE product_id = ? ${clause}
     ORDER BY created_at DESC`,
    params
  );
};

exports.createReview = async (productId, payload) => {
  const now = new Date().toISOString();

  await db.run('BEGIN TRANSACTION');
  try {
    const result = await db.run(
      `INSERT INTO product_reviews
        (product_id, user_id, rating, title, comment, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        productId,
        payload.user_id,
        Number(payload.rating),
        payload.title || null,
        payload.comment || null,
        payload.status || 'pending',
        now,
        now
      ]
    );

    await refreshProductAggregates(productId);
    await db.run('COMMIT');
    return db.get('SELECT * FROM product_reviews WHERE id = ?', [result.lastID]);
  } catch (error) {
    await db.run('ROLLBACK');
    throw error;
  }
};

exports.updateReviewStatus = async (reviewId, status) => {
  const review = await db.get('SELECT * FROM product_reviews WHERE id = ?', [reviewId]);
  if (!review) return null;

  await db.run(
    `UPDATE product_reviews
     SET status = ?, updated_at = ?
     WHERE id = ?`,
    [status, new Date().toISOString(), reviewId]
  );

  await refreshProductAggregates(review.product_id);
  return db.get('SELECT * FROM product_reviews WHERE id = ?', [reviewId]);
};


