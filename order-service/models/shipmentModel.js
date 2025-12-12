const db = require('./db');

exports.listShipments = (filters = {}) => {
  let sql = 'SELECT * FROM shipments WHERE 1 = 1';
  const params = [];

  if (filters.order_id) {
    sql += ' AND order_id = ?';
    params.push(filters.order_id);
  }
  if (filters.status) {
    sql += ' AND status = ?';
    params.push(filters.status);
  }

  sql += ' ORDER BY created_at DESC';
  return db.all(sql, params);
};

exports.findById = (id) => db.get('SELECT * FROM shipments WHERE id = ?', [id]);

exports.createShipment = async (payload) => {
  const result = await db.run(
    `INSERT INTO shipments
      (order_id, tracking_number, carrier, estimated_delivery, actual_delivery, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.order_id,
      payload.tracking_number || null,
      payload.carrier || null,
      payload.estimated_delivery || null,
      payload.actual_delivery || null,
      payload.status || 'pending',
      new Date().toISOString(),
      new Date().toISOString()
    ]
  );

  return exports.findById(result.lastID);
};

exports.updateShipment = async (id, payload) => {
  const existing = await exports.findById(id);
  if (!existing) return null;

  await db.run(
    `UPDATE shipments
     SET tracking_number = ?, carrier = ?, estimated_delivery = ?, actual_delivery = ?, status = ?, updated_at = ?
     WHERE id = ?`,
    [
      payload.tracking_number ?? existing.tracking_number,
      payload.carrier ?? existing.carrier,
      payload.estimated_delivery ?? existing.estimated_delivery,
      payload.actual_delivery ?? existing.actual_delivery,
      payload.status || existing.status,
      new Date().toISOString(),
      id
    ]
  );

  return exports.findById(id);
};

exports.deleteShipment = async (id) => {
  const result = await db.run('DELETE FROM shipments WHERE id = ?', [id]);
  return result.changes > 0;
};

exports.listTrackingLogs = (shipmentId) =>
  db.all('SELECT * FROM shipment_tracking_logs WHERE shipment_id = ? ORDER BY timestamp DESC', [
    shipmentId
  ]);

exports.addTrackingLog = async (shipmentId, payload) => {
  const result = await db.run(
    `INSERT INTO shipment_tracking_logs (shipment_id, status, location, description, timestamp)
     VALUES (?, ?, ?, ?, ?)`,
    [
      shipmentId,
      payload.status || null,
      payload.location || null,
      payload.description || null,
      payload.timestamp || new Date().toISOString()
    ]
  );

  return db.get('SELECT * FROM shipment_tracking_logs WHERE id = ?', [result.lastID]);
};


