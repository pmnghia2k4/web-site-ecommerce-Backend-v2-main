const db = require('./db');

const defaultPrefs = {
  email_notifications: 1,
  push_notifications: 1,
  promotional_emails: 1,
  order_updates: 1,
  payment_updates: 1,
  shipping_updates: 1,
  review_notifications: 1
};

exports.getPreferences = async (userId) => {
  const prefs = await db.get('SELECT * FROM notification_preferences WHERE user_id = ?', [userId]);
  if (prefs) return prefs;

  const result = await db.run(
    `INSERT INTO notification_preferences
      (user_id, email_notifications, push_notifications, promotional_emails, order_updates,
       payment_updates, shipping_updates, review_notifications, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      defaultPrefs.email_notifications,
      defaultPrefs.push_notifications,
      defaultPrefs.promotional_emails,
      defaultPrefs.order_updates,
      defaultPrefs.payment_updates,
      defaultPrefs.shipping_updates,
      defaultPrefs.review_notifications,
      new Date().toISOString(),
      new Date().toISOString()
    ]
  );

  return db.get('SELECT * FROM notification_preferences WHERE id = ?', [result.lastID]);
};

exports.updatePreferences = async (userId, payload = {}) => {
  const prefs = await exports.getPreferences(userId);

  const fields = [
    'email_notifications',
    'push_notifications',
    'promotional_emails',
    'order_updates',
    'payment_updates',
    'shipping_updates',
    'review_notifications'
  ];

  const updates = [];
  const params = [];

  fields.forEach((field) => {
    if (typeof payload[field] !== 'undefined') {
      updates.push(`${field} = ?`);
      params.push(payload[field] ? 1 : 0);
    }
  });

  if (!updates.length) return prefs;

  updates.push('updated_at = ?');
  params.push(new Date().toISOString(), prefs.id);

  await db.run(
    `UPDATE notification_preferences SET ${updates.join(', ')} WHERE id = ?`,
    params
  );

  return db.get('SELECT * FROM notification_preferences WHERE id = ?', [prefs.id]);
};


