// const ProductModel = require('../models/productModel');

// const normalizeProductPayload = (payload = {}) => {
//   const normalized = { ...payload };
//   const numericFields = ['price', 'cost_price', 'discount_percent', 'stock_quantity', 'category_id'];

//   numericFields.forEach((field) => {
//     if (
//       typeof normalized[field] !== 'undefined' &&
//       normalized[field] !== null &&
//       normalized[field] !== ''
//     ) {
//       const value = Number(normalized[field]);
//       if (Number.isNaN(value)) {
//         throw new Error(`Trường ${field} phải là số`);
//       }
//       normalized[field] = value;
//     }
//   });

//   if (typeof normalized.is_featured !== 'undefined') {
//     const stringValue = normalized.is_featured.toString().toLowerCase();
//     normalized.is_featured = ['true', '1', 'yes', 'on'].includes(stringValue);
//   }

//   return normalized;
// };

// exports.healthCheck = (_req, res) => {
//   res.json({
//     status: 'UP',
//     service: 'product-service',
//     timestamp: new Date().toISOString()
//   });
// };

// exports.listProducts = async (req, res) => {
//   try {
//     const { data, pagination } = await ProductModel.listProducts(req.query);
//     res.json({ success: true, data, pagination });
//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       message: 'Không thể lấy danh sách sản phẩm',
//       error: error.message
//     });
//   }
// };

// exports.getProductById = async (req, res) => {
//   try {
//     const product = await ProductModel.getProductById(req.params.id);
//     if (!product) {
//       return res.status(404).json({
//         success: false,
//         message: 'Không tìm thấy sản phẩm'
//       });
//     }
//     res.json({ success: true, data: product });
//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       message: 'Không thể lấy thông tin sản phẩm',
//       error: error.message
//     });
//   }
// };

// exports.createProduct = async (req, res) => {
//   const requiredFields = ['name', 'sku', 'price', 'category_id'];

//   let payload;
//   try {
//     payload = normalizeProductPayload(req.body);
//   } catch (error) {
//     return res.status(400).json({ success: false, message: error.message });
//   }

//   const missing = requiredFields.filter((field) => !payload[field] && payload[field] !== 0);

//   if (missing.length) {
//     return res.status(400).json({
//       success: false,
//       message: `Vui lòng cung cấp đầy đủ các trường: ${missing.join(', ')}`
//     });
//   }

//   try {
//     const product = await ProductModel.createProduct(payload, req.files);
//     res.status(201).json({
//       success: true,
//       message: 'Tạo sản phẩm thành công',
//       data: product
//     });
//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       message: 'Không thể tạo sản phẩm',
//       error: error.message
//     });
//   }
// };

// exports.updateProduct = async (req, res) => {
//   let payload;
//   try {
//     payload = normalizeProductPayload(req.body);
//   } catch (error) {
//     return res.status(400).json({ success: false, message: error.message });
//   }

//   try {
//     const updated = await ProductModel.updateProduct(req.params.id, payload, req.files || []);
//     if (!updated) {
//       return res.status(404).json({
//         success: false,
//         message: 'Không tìm thấy sản phẩm'
//       });
//     }
//     res.json({
//       success: true,
//       message: 'Cập nhật sản phẩm thành công',
//       data: updated
//     });
//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       message: 'Không thể cập nhật sản phẩm',
//       error: error.message
//     });
//   }
// };

// exports.deleteProduct = async (req, res) => {
//   try {
//     const deleted = await ProductModel.deleteProduct(req.params.id);
//     if (!deleted) {
//       return res.status(404).json({
//         success: false,
//         message: 'Không tìm thấy sản phẩm'
//       });
//     }
//     res.json({ success: true, message: 'Xóa sản phẩm thành công' });
//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       message: 'Không thể xóa sản phẩm',
//       error: error.message
//     });
//   }
// };

// exports.updateStock = async (req, res) => {
//   if (typeof req.body.stock_quantity === 'undefined') {
//     return res.status(400).json({
//       success: false,
//       message: 'Thiếu trường stock_quantity'
//     });
//   }

//   try {
//     const product = await ProductModel.updateStock(req.params.id, req.body.stock_quantity);
//     if (!product) {
//       return res.status(404).json({
//         success: false,
//         message: 'Không tìm thấy sản phẩm'
//       });
//     }

//     res.json({
//       success: true,
//       message: 'Cập nhật tồn kho thành công',
//       data: product
//     });
//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       message: 'Không thể cập nhật tồn kho',
//       error: error.message
//     });
//   }
// };

const fs = require('fs');
const path = require('path');
const axios = require('axios');
const ProductModel = require('../models/productModel');

const normalizeProductPayload = (payload = {}) => {
  const normalized = { ...payload };
  const numericFields = ['price', 'cost_price', 'discount_percent', 'stock_quantity', 'category_id'];

  numericFields.forEach((field) => {
    if (typeof normalized[field] !== 'undefined' && normalized[field] !== null && normalized[field] !== '') {
      const value = Number(normalized[field]);
      if (Number.isNaN(value)) throw new Error(`Trường ${field} phải là số`);
      normalized[field] = value;
    }
  });

  if (typeof normalized.is_featured !== 'undefined') {
    const stringValue = normalized.is_featured.toString().toLowerCase();
    normalized.is_featured = ['true', '1', 'yes', 'on'].includes(stringValue);
  }
  return normalized;
};

exports.healthCheck = (_req, res) => {
  res.json({ status: 'UP', service: 'product-service', timestamp: new Date().toISOString() });
};

exports.listProducts = async (req, res) => {
  try {
    const { data, pagination } = await ProductModel.listProducts(req.query);
    res.json({ success: true, data, pagination });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Không thể lấy danh sách sản phẩm', error: error.message });
  }
};

exports.getProductById = async (req, res) => {
  try {
    const product = await ProductModel.getProductById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
    res.json({ success: true, data: product });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi server', error: error.message });
  }
};

exports.createProduct = async (req, res) => {
  let payload;
  try {
    payload = normalizeProductPayload(req.body);
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }

  const requiredFields = ['name', 'sku', 'price', 'category_id'];
  const missing = requiredFields.filter((field) => !payload[field] && payload[field] !== 0);

  if (missing.length) {
    return res.status(400).json({ success: false, message: `Thiếu trường: ${missing.join(', ')}` });
  }

  try {
    // Truyền req.files (ảnh mới) vào Model
    const product = await ProductModel.createProduct(payload, req.files);
    res.status(201).json({ success: true, message: 'Tạo sản phẩm thành công', data: product });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Không thể tạo sản phẩm', error: error.message });
  }
};

exports.updateProduct = async (req, res) => {
  let payload;
  try {
    payload = normalizeProductPayload(req.body);
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }

  try {
    // Truyền req.files (ảnh mới) vào Model
    const updated = await ProductModel.updateProduct(req.params.id, payload, req.files);
    if (!updated) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
    
    res.json({ success: true, message: 'Cập nhật sản phẩm thành công', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi cập nhật', error: error.message });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const deleted = await ProductModel.deleteProduct(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
    res.json({ success: true, message: 'Xóa sản phẩm thành công' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi xóa', error: error.message });
  }
};

exports.updateStock = async (req, res) => {
    // ... Giữ nguyên như cũ ...
    if (typeof req.body.stock_quantity === 'undefined') return res.status(400).json({ message: 'Thiếu stock_quantity' });
    try {
        const product = await ProductModel.updateStock(req.params.id, req.body.stock_quantity);
        if (!product) return res.status(404).json({ message: 'Not found' });
        res.json({ success: true, data: product });
    } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.downloadProductImage = async (req, res) => {
  try {
    const product = await ProductModel.getProductById(req.params.id);
    if (!product || !product.images || product.images.length === 0) {
      return res.status(404).json({ message: 'Sản phẩm không có ảnh' });
    }

    const downloadFolder = path.join(__dirname, '..', 'downloads');
    if (!fs.existsSync(downloadFolder)) fs.mkdirSync(downloadFolder);

    const downloadPromises = product.images.map(async (image, index) => {
        try {
            const imageUrl = image.image_url;
            // Xử lý đuôi file
            const extension = path.extname(imageUrl).split('?')[0] || '.jpg';
            const filename = `product-${product.id}-img-${index + 1}${extension}`;
            const localFilePath = path.join(downloadFolder, filename);

            console.log(`Đang tải ảnh: ${imageUrl}`);
            const response = await axios({ method: 'GET', url: imageUrl, responseType: 'stream' });

            const writer = fs.createWriteStream(localFilePath);
            response.data.pipe(writer);

            return new Promise((resolve, reject) => {
                writer.on('finish', () => resolve(localFilePath));
                writer.on('error', reject);
            });
        } catch (err) {
            console.error('Lỗi tải 1 ảnh:', err.message);
            return null;
        }
    });

    const results = await Promise.all(downloadPromises);
    const savedPaths = results.filter(p => p !== null);

    res.json({ success: true, message: `Đã tải ${savedPaths.length} ảnh`, files: savedPaths });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi khi tải ảnh', error: error.message });
  }
};