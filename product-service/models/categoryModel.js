const db = require('./db');
const slugify = require('../functions/slugify');

const ensureUniqueSlug = async (baseSlug, excludeId = null) => {
  let slug = baseSlug;
  let counter = 1;
  // Loop until slug unique
  while (true) {
    const existing = await db.get(
      `SELECT id FROM categories WHERE slug = ? ${excludeId ? 'AND id != ?' : ''}`,
      excludeId ? [slug, excludeId] : [slug]
    );
    if (!existing) return slug;
    slug = `${baseSlug}-${counter++}`;
  }
};

exports.listCategories = () => db.all(`
  SELECT *
  FROM categories
  ORDER BY sort_order ASC, name ASC
`);

exports.getCategoryById = (id) => db.get('SELECT * FROM categories WHERE id = ?', [id]);

exports.createCategory = async (payload) => {
  const baseSlug = slugify(payload.slug || payload.name);
  const slug = await ensureUniqueSlug(baseSlug);
  const now = new Date().toISOString();

  const parentId =
    typeof payload.parent_id !== 'undefined' && payload.parent_id !== ''
      ? Number(payload.parent_id)
      : null;
  const sortOrder =
    typeof payload.sort_order !== 'undefined' ? Number(payload.sort_order) : 0;

  const result = await db.run(
    `INSERT INTO categories (name, slug, description, image_url, parent_id, status, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.name,
      slug,
      payload.description || null,
      payload.image_url || null,
      parentId,
      payload.status || 'active',
      sortOrder,
      now,
      now
    ]
  );

  return exports.getCategoryById(result.lastID);
};

exports.updateCategory = async (id, payload) => {
  const existing = await exports.getCategoryById(id);
  if (!existing) return null;

  let slug = existing.slug;
  if (payload.name || payload.slug) {
    const baseSlug = slugify(payload.slug || payload.name || existing.name);
    slug = await ensureUniqueSlug(baseSlug, id);
  }

  const now = new Date().toISOString();

  const parentId =
    typeof payload.parent_id !== 'undefined'
      ? (payload.parent_id === null || payload.parent_id === ''
          ? null
          : Number(payload.parent_id))
      : existing.parent_id;
  const sortOrder =
    typeof payload.sort_order !== 'undefined'
      ? Number(payload.sort_order)
      : existing.sort_order;

  await db.run(
    `UPDATE categories
     SET name = ?, slug = ?, description = ?, image_url = ?, parent_id = ?, status = ?, sort_order = ?, updated_at = ?
     WHERE id = ?`,
    [
      payload.name || existing.name,
      slug,
      payload.description ?? existing.description,
      payload.image_url ?? existing.image_url,
      parentId,
      payload.status || existing.status,
      sortOrder,
      now,
      id
    ]
  );

  return exports.getCategoryById(id);
};

exports.deleteCategory = async (id) => {
  const result = await db.run('DELETE FROM categories WHERE id = ?', [id]);
  return result.changes > 0;
};

