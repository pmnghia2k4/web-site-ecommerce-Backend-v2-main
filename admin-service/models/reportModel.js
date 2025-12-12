const db = require('./db');

const buildFilters = (filters = {}) => {
  let clause = 'WHERE 1 = 1';
  const params = [];

  if (filters.report_type) {
    clause += ' AND report_type = ?';
    params.push(filters.report_type);
  }
  if (filters.generated_by) {
    clause += ' AND generated_by = ?';
    params.push(Number(filters.generated_by));
  }

  return { clause, params };
};

exports.listReports = async (filters = {}) => {
  const { clause, params } = buildFilters(filters);
  const limit = Number(filters.limit) || 20;
  const page = Number(filters.page) || 1;
  const offset = (page - 1) * limit;

  const rows = await db.all(
    `SELECT * FROM reports ${clause} ORDER BY generated_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const totalRow = await db.get(
    `SELECT COUNT(*) as total FROM reports ${clause}`,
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

exports.findById = (id) => db.get('SELECT * FROM reports WHERE id = ?', [id]);

exports.createReport = async (payload) => {
  const result = await db.run(
    `INSERT INTO reports
      (report_type, period_start, period_end, total_orders, total_revenue, total_discount,
       average_order_value, total_customers, new_customers, generated_by, generated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
    [
      payload.report_type,
      payload.period_start || null,
      payload.period_end || null,
      Number(payload.total_orders) || 0,
      Number(payload.total_revenue) || 0,
      Number(payload.total_discount) || 0,
      Number(payload.average_order_value) || 0,
      Number(payload.total_customers) || 0,
      Number(payload.new_customers) || 0,
      payload.generated_by || null
    ]
  );

  return exports.findById(result.lastID);
};

exports.deleteReport = async (id) => {
  const result = await db.run('DELETE FROM reports WHERE id = ?', [id]);
  return result.changes > 0;
};

