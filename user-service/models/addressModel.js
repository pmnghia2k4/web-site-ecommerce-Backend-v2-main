const db = require('./db');

exports.listAddresses = (userId) =>
  db.all(
    'SELECT * FROM user_addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC',
    [userId]
  );

exports.findById = (userId, addressId) =>
  db.get('SELECT * FROM user_addresses WHERE user_id = ? AND id = ?', [userId, addressId]);

const ensureSingleDefault = async (userId, isDefault) => {
  if (!isDefault) return;
  await db.run('UPDATE user_addresses SET is_default = 0 WHERE user_id = ?', [userId]);
};

exports.createAddress = async (userId, payload) => {
  const now = new Date().toISOString();
  await ensureSingleDefault(userId, payload.is_default);

  const result = await db.run(
    `INSERT INTO user_addresses
      (user_id, address_type, full_name, phone, address_line1, address_line2, city, state_province, postal_code, country, is_default, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      payload.address_type || 'home',
      payload.full_name,
      payload.phone || null,
      payload.address_line1,
      payload.address_line2 || null,
      payload.city,
      payload.state_province || null,
      payload.postal_code,
      payload.country,
      payload.is_default ? 1 : 0,
      now,
      now
    ]
  );

  return exports.findById(userId, result.lastID);
};

exports.updateAddress = async (userId, addressId, payload) => {
  const existing = await exports.findById(userId, addressId);
  if (!existing) return null;

  await ensureSingleDefault(userId, payload.is_default);

  const now = new Date().toISOString();

  await db.run(
    `UPDATE user_addresses
     SET address_type = ?, full_name = ?, phone = ?, address_line1 = ?, address_line2 = ?, city = ?, state_province = ?, postal_code = ?, country = ?, is_default = ?, updated_at = ?
     WHERE id = ? AND user_id = ?`,
    [
      payload.address_type || existing.address_type,
      payload.full_name || existing.full_name,
      payload.phone ?? existing.phone,
      payload.address_line1 || existing.address_line1,
      payload.address_line2 ?? existing.address_line2,
      payload.city || existing.city,
      payload.state_province ?? existing.state_province,
      payload.postal_code || existing.postal_code,
      payload.country || existing.country,
      typeof payload.is_default !== 'undefined' ? (payload.is_default ? 1 : 0) : existing.is_default,
      now,
      addressId,
      userId
    ]
  );

  return exports.findById(userId, addressId);
};

exports.deleteAddress = async (userId, addressId) => {
  const result = await db.run('DELETE FROM user_addresses WHERE id = ? AND user_id = ?', [
    addressId,
    userId
  ]);
  return result.changes > 0;
};


