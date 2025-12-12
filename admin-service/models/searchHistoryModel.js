const db = require('./db');

const buildFilters = (filters = {}) => {
  let clause = 'WHERE 1 = 1';
  const params = [];

  if (filters.user_id) {
    clause += ' AND user_id = ?';
    params.push(Number(filters.user_id));
  }
  if (filters.search_keyword) {
    clause += ' AND LOWER(search_keyword) LIKE LOWER(?)';
    params.push(`%${filters.search_keyword}%`);
  }

  return { clause, params };
};

exports.listSearchHistory = async (filters = {}) => {
  const { clause, params } = buildFilters(filters);
  const limit = Number(filters.limit) || 20;
  const page = Number(filters.page) || 1;
  const offset = (page - 1) * limit;

  const rows = await db.all(
    `SELECT * FROM search_history ${clause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const totalRow = await db.get(
    `SELECT COUNT(*) as total FROM search_history ${clause}`,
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

exports.createSearchHistory = async (payload) => {
  const result = await db.run(
    `INSERT INTO search_history
      (user_id, search_keyword, results_count, created_at)
     VALUES (?, ?, ?, CURRENT_TIMESTAMP)`,
    [
      payload.user_id || null,
      payload.search_keyword,
      Number(payload.results_count) || 0
    ]
  );

  return db.get('SELECT * FROM search_history WHERE id = ?', [result.lastID]);
};

exports.getPopularSearches = async (limit = 10) => {
  const rows = await db.all(
    `SELECT 
      search_keyword,
      COUNT(*) as search_count,
      MAX(created_at) as last_searched
     FROM search_history
     WHERE search_keyword IS NOT NULL AND search_keyword != ''
     GROUP BY search_keyword
     ORDER BY search_count DESC, last_searched DESC
     LIMIT ?`,
    [Number(limit)]
  );

  return rows;
};

