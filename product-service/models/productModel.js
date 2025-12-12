// const fs = require('fs');
// const path = require('path');
// const db = require('./db');
// const slugify = require('../functions/slugify');

// const uploadDir = path.join(__dirname, '..', 'upload');

// const parseBooleanFlag = (value) => {
//   if (typeof value === 'boolean') return value;
//   if (typeof value === 'number') return value === 1;
//   if (typeof value === 'string') {
//     return ['true', '1', 'yes', 'on'].includes(value.toLowerCase());
//   }
//   return false;
// };

// const ensureUniqueSlug = async (baseSlug, excludeId = null) => {
//   let slug = baseSlug;
//   let counter = 1;
//   while (true) {
//     const existing = await db.get(
//       `SELECT id FROM products WHERE slug = ? ${excludeId ? 'AND id != ?' : ''}`,
//       excludeId ? [slug, excludeId] : [slug]
//     );
//     if (!existing) return slug;
//     slug = `${baseSlug}-${counter++}`;
//   }
// };

// const buildFilters = (filters = {}) => {
//   let clause = '';
//   const params = [];

//   const categoryFilter = filters.categoryId ?? filters.category_id;
//   if (categoryFilter) {
//     clause += ' AND p.category_id = ?';
//     params.push(Number(categoryFilter));
//   }
//   if (filters.status) {
//     clause += ' AND p.status = ?';
//     params.push(filters.status);
//   }
//   if (typeof filters.isFeatured !== 'undefined') {
//     clause += ' AND p.is_featured = ?';
//     params.push(parseBooleanFlag(filters.isFeatured) ? 1 : 0);
//   }
//   const keyword = filters.search || filters.keyword || filters.q;
//   if (keyword) {
//     clause += ' AND (LOWER(p.name) LIKE LOWER(?) OR LOWER(p.slug) LIKE LOWER(?))';
//     params.push(`%${keyword}%`, `%${keyword}%`);
//   }
//   const minPrice = filters.minPrice ?? filters.min_price;
//   if (typeof minPrice !== 'undefined' && minPrice !== '') {
//     clause += ' AND p.price >= ?';
//     params.push(Number(minPrice));
//   }
//   const maxPrice = filters.maxPrice ?? filters.max_price;
//   if (typeof maxPrice !== 'undefined' && maxPrice !== '') {
//     clause += ' AND p.price <= ?';
//     params.push(Number(maxPrice));
//   }

//   return { clause, params };
// };

// const attachRelations = async (products) => {
//   if (!products.length) return [];
//   const ids = products.map((p) => p.id);
//   const placeholders = ids.map(() => '?').join(', ');

//   const [images, attributes] = await Promise.all([
//     db.all(
//       `SELECT * FROM product_images WHERE product_id IN (${placeholders}) ORDER BY sort_order ASC`,
//       ids
//     ),
//     db.all(
//       `SELECT * FROM product_attributes WHERE product_id IN (${placeholders}) ORDER BY attribute_name ASC`,
//       ids
//     )
//   ]);

//   return products.map((product) => ({
//     ...product,
//     images: images.filter((img) => img.product_id === product.id),
//     attributes: attributes.filter((attr) => attr.product_id === product.id)
//   }));
// };

// const parseAttributes = (raw) => {
//   if (!raw) return [];
//   if (Array.isArray(raw)) return raw;
//   try {
//     const parsed = JSON.parse(raw);
//     return Array.isArray(parsed) ? parsed : [];
//   } catch (error) {
//     return [];
//   }
// };

// const collectBodyImages = (raw) => {
//   if (!raw) return [];
//   if (Array.isArray(raw)) return raw;
//   try {
//     const parsed = JSON.parse(raw);
//     return Array.isArray(parsed) ? parsed : [];
//   } catch {
//     return [];
//   }
// };

// const normalizeFileImages = (files = []) =>
//   files.map((file, index) => ({
//     image_url: `/uploads/${path.basename(file.path)}`,
//     alt_text: file.originalname,
//     is_primary: index === 0 ? 1 : 0,
//     sort_order: index
//   }));

// const deleteLocalImages = async (imageRecords = []) => {
//   imageRecords.forEach((img) => {
//     if (!img.image_url) return;
//     if (/^https?:\/\//i.test(img.image_url)) return;
//     const relative = img.image_url.replace(/^\//, '');
//     const filePath = path.join(__dirname, '..', relative);
//     fs.unlink(filePath, (err) => {
//       if (err && err.code !== 'ENOENT') {
//         console.warn(`Không thể xóa file ${filePath}:`, err.message);
//       }
//     });
//   });
// };

// exports.listProducts = async (filters = {}) => {
//   const { clause, params } = buildFilters(filters);
//   const limit = Number(filters.limit) || 20;
//   const page = Number(filters.page) || 1;
//   const offset = (page - 1) * limit;

//   const rows = await db.all(
//     `
//       SELECT p.*, c.name as category_name
//       FROM products p
//       LEFT JOIN categories c ON p.category_id = c.id
//       WHERE 1 = 1 ${clause}
//       ORDER BY p.created_at DESC
//       LIMIT ? OFFSET ?
//     `,
//     [...params, limit, offset]
//   );

//   const totalRow = await db.get(
//     `SELECT COUNT(*) as total
//      FROM products p
//      WHERE 1 = 1 ${clause}`,
//     params
//   );

//   const enriched = await attachRelations(rows);
//   return {
//     data: enriched,
//     pagination: {
//       total: totalRow?.total || 0,
//       page,
//       limit,
//       pages: Math.ceil((totalRow?.total || 0) / limit) || 1
//     }
//   };
// };

// exports.getProductById = async (id) => {
//   const row = await db.get(
//     `
//     SELECT p.*, c.name as category_name
//     FROM products p
//     LEFT JOIN categories c ON p.category_id = c.id
//     WHERE p.id = ?
//   `,
//     [id]
//   );
//   if (!row) return null;
//   const [images, attributes] = await Promise.all([
//     db.all('SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order ASC', [id]),
//     db.all('SELECT * FROM product_attributes WHERE product_id = ? ORDER BY attribute_name ASC', [id])
//   ]);

//   return { ...row, images, attributes };
// };

// exports.createProduct = async (payload, files = []) => {
//   const baseSlug = slugify(payload.slug || payload.name);
//   const slug = await ensureUniqueSlug(baseSlug);
//   const now = new Date().toISOString();

//   const bodyImages = collectBodyImages(payload.images);
//   const fileImages = normalizeFileImages(files);
//   const mergedImages = [...fileImages, ...bodyImages];
//   const attributes = parseAttributes(payload.attributes);
//   const stockQuantity =
//     typeof payload.stock_quantity !== 'undefined' ? Number(payload.stock_quantity) : 0;
//   const costPrice =
//     typeof payload.cost_price !== 'undefined' && payload.cost_price !== ''
//       ? Number(payload.cost_price)
//       : null;
//   const discountPercent =
//     typeof payload.discount_percent !== 'undefined'
//       ? Number(payload.discount_percent)
//       : 0;

//   await db.run('BEGIN TRANSACTION');
//   try {
//     const insert = await db.run(
//       `INSERT INTO products
//         (sku, name, slug, description, short_description, category_id, price, cost_price, discount_percent,
//          stock_quantity, status, is_featured, created_at, updated_at)
//        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
//       [
//         payload.sku,
//         payload.name,
//         slug,
//         payload.description || null,
//         payload.short_description || null,
//         Number(payload.category_id),
//         Number(payload.price),
//         costPrice,
//         discountPercent,
//         stockQuantity,
//         payload.status || 'active',
//         parseBooleanFlag(payload.is_featured) ? 1 : 0,
//         now,
//         now
//       ]
//     );

//     const productId = insert.lastID;

//     for (let index = 0; index < mergedImages.length; index += 1) {
//       const image = mergedImages[index];
//       await db.run(
//         `INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order)
//          VALUES (?, ?, ?, ?, ?)`,
//         [
//           productId,
//           image.image_url || image,
//           image.alt_text || null,
//           image.is_primary ? 1 : index === 0 ? 1 : 0,
//           typeof image.sort_order === 'number' ? image.sort_order : index
//         ]
//       );
//     }

//     for (const attribute of attributes) {
//       if (!attribute.attribute_name || !attribute.attribute_value) continue;
//       await db.run(
//         `INSERT INTO product_attributes (product_id, attribute_name, attribute_value)
//          VALUES (?, ?, ?)`,
//         [productId, attribute.attribute_name, attribute.attribute_value]
//       );
//     }

//     await db.run('COMMIT');
//     return exports.getProductById(productId);
//   } catch (error) {
//     await db.run('ROLLBACK');
//     throw error;
//   }
// };

// exports.updateProduct = async (id, payload, files = []) => {
//   const existing = await exports.getProductById(id);
//   if (!existing) return null;

//   const baseSlug = slugify(payload.slug || payload.name || existing.name);
//   const slug = await ensureUniqueSlug(baseSlug, id);
//   const now = new Date().toISOString();

//   const shouldReplaceImages = files.length > 0 || payload.images;
//   const bodyImages = collectBodyImages(payload.images);
//   const fileImages = normalizeFileImages(files);
//   const mergedImages = [...fileImages, ...bodyImages];
//   const attributes = parseAttributes(payload.attributes);

//   await db.run('BEGIN TRANSACTION');
//   try {
//     await db.run(
//       `UPDATE products
//        SET sku = ?, name = ?, slug = ?, description = ?, short_description = ?, category_id = ?,
//            price = ?, cost_price = ?, discount_percent = ?, stock_quantity = ?, status = ?, is_featured = ?,
//            updated_at = ?
//        WHERE id = ?`,
//       [
//         payload.sku || existing.sku,
//         payload.name || existing.name,
//         slug,
//         payload.description ?? existing.description,
//         payload.short_description ?? existing.short_description,
//         Number(payload.category_id || existing.category_id),
//         typeof payload.price !== 'undefined' ? Number(payload.price) : existing.price,
//         typeof payload.cost_price !== 'undefined'
//           ? Number(payload.cost_price)
//           : existing.cost_price,
//         typeof payload.discount_percent !== 'undefined'
//           ? Number(payload.discount_percent)
//           : existing.discount_percent,
//         typeof payload.stock_quantity !== 'undefined'
//           ? Number(payload.stock_quantity)
//           : existing.stock_quantity,
//         payload.status || existing.status,
//         typeof payload.is_featured !== 'undefined'
//           ? (parseBooleanFlag(payload.is_featured) ? 1 : 0)
//           : existing.is_featured,
//         now,
//         id
//       ]
//     );

//     if (shouldReplaceImages) {
//       const currentImages = await db.all('SELECT * FROM product_images WHERE product_id = ?', [id]);
//       await db.run('DELETE FROM product_images WHERE product_id = ?', [id]);
//       await deleteLocalImages(currentImages);

//       for (let index = 0; index < mergedImages.length; index += 1) {
//         const image = mergedImages[index];
//         await db.run(
//           `INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order)
//            VALUES (?, ?, ?, ?, ?)`,
//           [
//             id,
//             image.image_url || image,
//             image.alt_text || null,
//             image.is_primary ? 1 : index === 0 ? 1 : 0,
//             typeof image.sort_order === 'number' ? image.sort_order : index
//           ]
//         );
//       }
//     }

//     if (attributes.length) {
//       await db.run('DELETE FROM product_attributes WHERE product_id = ?', [id]);
//       for (const attribute of attributes) {
//         if (!attribute.attribute_name || !attribute.attribute_value) continue;
//         await db.run(
//           `INSERT INTO product_attributes (product_id, attribute_name, attribute_value)
//            VALUES (?, ?, ?)`,
//           [id, attribute.attribute_name, attribute.attribute_value]
//         );
//       }
//     }

//     await db.run('COMMIT');
//     return exports.getProductById(id);
//   } catch (error) {
//     await db.run('ROLLBACK');
//     throw error;
//   }
// };

// exports.deleteProduct = async (id) => {
//   const images = await db.all('SELECT * FROM product_images WHERE product_id = ?', [id]);
//   await db.run('BEGIN TRANSACTION');
//   try {
//     await db.run('DELETE FROM product_images WHERE product_id = ?', [id]);
//     await db.run('DELETE FROM product_attributes WHERE product_id = ?', [id]);
//     await db.run('DELETE FROM product_reviews WHERE product_id = ?', [id]);
//     const result = await db.run('DELETE FROM products WHERE id = ?', [id]);
//     await db.run('COMMIT');

//     await deleteLocalImages(images);
//     return result.changes > 0;
//   } catch (error) {
//     await db.run('ROLLBACK');
//     throw error;
//   }
// };

// exports.updateStock = async (id, stockQuantity) => {
//   const now = new Date().toISOString();
//   const result = await db.run(
//     'UPDATE products SET stock_quantity = ?, updated_at = ? WHERE id = ?',
//     [Number(stockQuantity), now, id]
//   );
//   return result.changes > 0 ? exports.getProductById(id) : null;
// };

// File: product-service/models/productModel.js
const db = require('./db');
const slugify = require('../functions/slugify');
const cloudinary = require('../config/cloudinary'); 

const parseBooleanFlag = (v) => typeof v === 'boolean' ? v : (typeof v === 'number' ? v===1 : ['true','1','yes','on'].includes((v||'').toLowerCase()));
const ensureUniqueSlug = async (base, excludeId=null) => {
  let slug=base, c=1;
  while(true){ const ex = await db.get(`SELECT id FROM products WHERE slug=? ${excludeId?'AND id!=?':''}`, excludeId?[slug,excludeId]:[slug]); if(!ex) return slug; slug=`${base}-${c++}`; }
};
const buildFilters = (filters) => { 
    let clause='',params=[]; 
    if(filters.categoryId){clause+=' AND p.category_id=?';params.push(filters.categoryId);} 
    if(filters.search){clause+=' AND (LOWER(p.name) LIKE LOWER(?) OR LOWER(p.sku) LIKE LOWER(?))';params.push(`%${filters.search}%`, `%${filters.search}%`);} 
    return {clause, params}; 
};
const attachRelations = async (products) => { 
    if(!products.length)return[]; const ids=products.map(p=>p.id), ph=ids.map(()=>'?').join(','); 
    const [imgs,attrs]=await Promise.all([db.all(`SELECT * FROM product_images WHERE product_id IN (${ph}) ORDER BY sort_order`, ids), db.all(`SELECT * FROM product_attributes WHERE product_id IN (${ph})`, ids)]); 
    return products.map(p=>({...p, images:imgs.filter(i=>i.product_id===p.id), attributes:attrs.filter(a=>a.product_id===p.id)})); 
};
const parseAttributes = (raw) => { try{ return typeof raw==='string'?JSON.parse(raw):raw||[]; }catch{return[];} };

// --- LOGIC XỬ LÝ ẢNH MỚI ---

const normalizeFileImages = (files = []) => files.map((file, i) => ({
    image_url: file.path, public_id: file.filename, alt_text: file.originalname, sort_order: i
}));

const normalizeBodyImages = (images) => {
    try { return typeof images === 'string' ? JSON.parse(images) : (images || []); } catch { return []; }
};

const deleteCloudinaryImages = async (imageRecords = []) => {
    const ids = imageRecords.map(i => i.public_id).filter(Boolean);
    if(ids.length) try { await cloudinary.api.delete_resources(ids); } catch(e) { console.error(e); }
};

// --- MAIN FUNCTIONS ---

exports.listProducts = async (filters={}) => {
    const {clause, params} = buildFilters(filters);
    const limit=Number(filters.limit)||20, offset=((Number(filters.page)||1)-1)*limit;
    const rows = await db.all(`SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id=c.id WHERE 1=1 ${clause} ORDER BY p.created_at DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
    const total = await db.get(`SELECT COUNT(*) as total FROM products p WHERE 1=1 ${clause}`, params);
    return { data: await attachRelations(rows), pagination: { total: total?.total||0, page: Number(filters.page)||1, limit } };
};

exports.getProductById = async (id) => {
    const row = await db.get(`SELECT * FROM products WHERE id=?`, [id]);
    if(!row) return null;
    const [imgs, attrs] = await Promise.all([db.all('SELECT * FROM product_images WHERE product_id=? ORDER BY sort_order', [id]), db.all('SELECT * FROM product_attributes WHERE product_id=?', [id])]);
    return {...row, images: imgs, attributes: attrs};
};

exports.createProduct = async (payload, files = []) => {
  const baseSlug = slugify(payload.slug || payload.name);
  const slug = await ensureUniqueSlug(baseSlug);
  const now = new Date().toISOString();

  // 1. Xử lý ảnh: Gộp ảnh Upload (files) + ảnh Cũ/URL (payload.images)
  const fileImages = normalizeFileImages(files);
  const bodyImages = normalizeBodyImages(payload.images);
  // Thứ tự: Ảnh cũ trước, ảnh mới sau (đây là quy ước để khớp với mảng màu Frontend gửi)
  const mergedImages = [...bodyImages, ...fileImages];

  // 2. Xử lý màu sắc của ảnh (JSON string array)
  // Frontend gửi: image_colors = ["#FF0000", null, "#00FF00"] khớp index với mergedImages
  let imageColors = [];
  try { imageColors = JSON.parse(payload.image_colors || '[]'); } catch {}

  const attributes = parseAttributes(payload.attributes);

  await db.run('BEGIN TRANSACTION');
  try {
    const res = await db.run(
      `INSERT INTO products (sku, name, slug, description, category_id, price, stock_quantity, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [payload.sku, payload.name, slug, payload.description, Number(payload.category_id), Number(payload.price), Number(payload.stock_quantity), payload.status||'active', now, now]
    );
    const pid = res.lastID;

    // Lưu ảnh kèm màu
    for (let i = 0; i < mergedImages.length; i++) {
      const img = mergedImages[i];
      const color = imageColors[i] || null; // Lấy màu tương ứng vị trí i
      await db.run(
        `INSERT INTO product_images (product_id, image_url, public_id, color, is_primary, sort_order) VALUES (?, ?, ?, ?, ?, ?)`,
        [pid, img.image_url, img.public_id, color, i===0?1:0, i]
      );
    }

    for (const attr of attributes) {
        if(attr.attribute_name) await db.run(`INSERT INTO product_attributes (product_id, attribute_name, attribute_value) VALUES (?,?,?)`, [pid, attr.attribute_name, attr.attribute_value]);
    }

    await db.run('COMMIT');
    return exports.getProductById(pid);
  } catch (error) { await db.run('ROLLBACK'); throw error; }
};

exports.updateProduct = async (id, payload, files = []) => {
  const existing = await exports.getProductById(id);
  if (!existing) return null;

  const slug = await ensureUniqueSlug(slugify(payload.slug || payload.name || existing.name), id);
  const now = new Date().toISOString();

  // Logic ảnh
  const fileImages = normalizeFileImages(files);
  const bodyImages = normalizeBodyImages(payload.images);
  const mergedImages = [...bodyImages, ...fileImages];
  
  // Logic màu ảnh
  let imageColors = [];
  try { imageColors = JSON.parse(payload.image_colors || '[]'); } catch {}

  const hasImageUpdate = files.length > 0 || payload.images !== undefined;

  await db.run('BEGIN TRANSACTION');
  try {
    await db.run(`UPDATE products SET name=?, price=?, stock_quantity=?, slug=?, updated_at=? WHERE id=?`, 
        [payload.name||existing.name, payload.price||existing.price, payload.stock_quantity||existing.stock_quantity, slug, now, id]);

    if (hasImageUpdate) {
        const oldImages = await db.all('SELECT * FROM product_images WHERE product_id = ?', [id]);
        const newPublicIds = mergedImages.map(i => i.public_id).filter(Boolean);
        const toDelete = oldImages.filter(old => old.public_id && !newPublicIds.includes(old.public_id));
        if (toDelete.length) await deleteCloudinaryImages(toDelete);

        await db.run('DELETE FROM product_images WHERE product_id=?', [id]);
        for (let i = 0; i < mergedImages.length; i++) {
             const img = mergedImages[i];
             const color = imageColors[i] || null;
             await db.run(`INSERT INTO product_images (product_id, image_url, public_id, color, is_primary, sort_order) VALUES (?,?,?,?,?,?)`, 
             [id, img.image_url, img.public_id, color, i===0?1:0, i]);
        }
    }

    // Update attributes
    const attributes = parseAttributes(payload.attributes);
    if (payload.attributes) { 
        await db.run('DELETE FROM product_attributes WHERE product_id = ?', [id]);
        for (const attr of attributes) {
             if (attr.attribute_name) await db.run(`INSERT INTO product_attributes (product_id, attribute_name, attribute_value) VALUES (?,?,?)`, [id, attr.attribute_name, attr.attribute_value]);
        }
    }

    await db.run('COMMIT');
    return exports.getProductById(id);
  } catch (error) { await db.run('ROLLBACK'); throw error; }
};

exports.deleteProduct = async (id) => { const imgs=await db.all('SELECT * FROM product_images WHERE product_id=?',[id]); await db.run('BEGIN TRANSACTION'); try{ const r=await db.run('DELETE FROM products WHERE id=?',[id]); if(r.changes>0) await deleteCloudinaryImages(imgs); await db.run('COMMIT'); return r.changes>0; }catch(e){ await db.run('ROLLBACK'); throw e; } };
exports.updateStock = async (id, qty) => { const r=await db.run('UPDATE products SET stock_quantity=? WHERE id=?',[qty,id]); return r.changes>0?exports.getProductById(id):null; };