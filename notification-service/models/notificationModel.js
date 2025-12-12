const db = require('./db');

const buildFilters = (filters = {}) => {
  let clause = 'WHERE 1 = 1';
  const params = [];

  if (filters.user_id) {
    clause += ' AND user_id = ?';
    params.push(filters.user_id);
  }
  if (filters.notification_type) {
    clause += ' AND notification_type = ?';
    params.push(filters.notification_type);
  }
  if (typeof filters.is_read !== 'undefined') {
    clause += ' AND is_read = ?';
    params.push(filters.is_read === 'true' || filters.is_read === true ? 1 : 0);
  }

  return { clause, params };
};

exports.listNotifications = async (filters = {}) => {
  const { clause, params } = buildFilters(filters);
  const limit = Number(filters.limit) || 20;
  const page = Number(filters.page) || 1;
  const offset = (page - 1) * limit;

  const rows = await db.all(
    `SELECT * FROM notifications ${clause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const totalRow = await db.get(
    `SELECT COUNT(*) as total FROM notifications ${clause}`,
    params
  );

  return {
    data: rows,
    pagination: {
      total: totalRow?.total || 0,
      page,
      limit,
      pages: Math.ceil((totalRow?.total || 0) / limit) || 1
    }
  };
};

exports.findById = (id) => db.get('SELECT * FROM notifications WHERE id = ?', [id]);

exports.createNotification = async (payload) => {
  const now = new Date().toISOString();
  const result = await db.run(
    `INSERT INTO notifications
      (user_id, notification_type, title, message, related_id, related_type, is_read, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.user_id,
      payload.notification_type,
      payload.title,
      payload.message,
      payload.related_id || null,
      payload.related_type || null,
      payload.is_read ? 1 : 0,
      now
    ]
  );

  return exports.findById(result.lastID);
};

exports.markAsRead = async (id) => {
  await db.run(
    'UPDATE notifications SET is_read = 1, read_at = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [new Date().toISOString(), id]
  );
  return exports.findById(id);
};

exports.deleteNotification = async (id) => {
  const result = await db.run('DELETE FROM notifications WHERE id = ?', [id]);
  return result.changes > 0;
};


