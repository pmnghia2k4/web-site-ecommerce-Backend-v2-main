# ☁️ HƯỚNG DẪN TÍCH HỢP CLOUDINARY CHO ẢNH SẢN PHẨM

## 📋 Tổng quan

Cloudinary là dịch vụ lưu trữ và quản lý ảnh trên cloud. Thay vì lưu ảnh local, bạn sẽ:
- Upload ảnh lên Cloudinary
- Lưu URL ảnh vào database
- Cloudinary tự động optimize, resize, transform ảnh
- CDN tự động để tăng tốc độ tải

---

## 🏗️ Kiến trúc thiết kế

### Trước (Local Storage):
```
Client → Upload → Multer (save local) → Database (lưu path local)
```

### Sau (Cloudinary):
```
Client → Upload → Multer (buffer) → Cloudinary API → Database (lưu Cloudinary URL)
```

---

## 📁 Cấu trúc thư mục đề xuất

```
product-service/
├── config/
│   ├── cloudinary.js          ✅ (Đã có)
│   └── database.js
├── functions/
│   ├── upload.js              ⚠️ (Cần sửa - hiện đang lưu local)
│   ├── cloudinaryUpload.js    ✨ (Mới - upload lên Cloudinary)
│   └── slugify.js
├── controllers/
│   └── productController.js    ⚠️ (Cần sửa để dùng Cloudinary)
└── models/
    └── productModel.js         ⚠️ (Cần sửa để lưu Cloudinary URL)
```

---

## 🔧 BƯỚC 1: Cài đặt Dependencies

### 1.1. Kiểm tra package.json

**File:** `product-service/package.json`

**Đảm bảo có:**
```json
{
  "dependencies": {
    "cloudinary": "^1.41.3",
    "multer": "^1.4.5-lts.1",
    "multer-storage-cloudinary": "^4.0.0"
  }
}
```

**Nếu chưa có, cài đặt:**
```bash
cd product-service
npm install cloudinary multer-storage-cloudinary
```

---

## ⚙️ BƯỚC 2: Cấu hình Environment Variables

### 2.1. Lấy thông tin từ Cloudinary Dashboard

1. Đăng ký/Đăng nhập: https://cloudinary.com/
2. Vào Dashboard → Settings
3. Copy các thông tin:
   - **Cloud Name**
   - **API Key**
   - **API Secret**

### 2.2. Thêm vào `.env`

**File:** `product-service/.env`

```env
# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Optional: Upload Preset (nếu dùng)
CLOUDINARY_UPLOAD_PRESET=your-preset-name

# Optional: Folder structure
CLOUDINARY_FOLDER=products
```

### 2.3. Tạo `.env.example`

**File:** `product-service/.env.example`

```env
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
CLOUDINARY_UPLOAD_PRESET=
CLOUDINARY_FOLDER=products
```

---

## 📝 BƯỚC 3: Tạo Cloudinary Upload Helper

### 3.1. Tạo file `product-service/functions/cloudinaryUpload.js`

**Nhiệm vụ:**
- Upload ảnh lên Cloudinary
- Xử lý multiple files
- Transform/optimize ảnh
- Trả về URLs

**Code:**

```javascript
const cloudinary = require('../config/cloudinary');
const { Readable } = require('stream');

/**
 * Upload buffer lên Cloudinary
 * @param {Buffer} buffer - File buffer
 * @param {Object} options - Upload options
 * @returns {Promise<Object>} Cloudinary result
 */
const uploadBuffer = (buffer, options = {}) => {
  return new Promise((resolve, reject) => {
    const uploadOptions = {
      folder: process.env.CLOUDINARY_FOLDER || 'products',
      resource_type: 'image',
      allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
      transformation: [
        {
          width: 1200,
          height: 1200,
          crop: 'limit',
          quality: 'auto',
          fetch_format: 'auto'
        }
      ],
      ...options
    };

    const uploadStream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    // Convert buffer to stream
    const stream = Readable.from(buffer);
    stream.pipe(uploadStream);
  });
};

/**
 * Upload file từ multer file object
 * @param {Object} file - Multer file object
 * @param {Object} options - Upload options
 * @returns {Promise<Object>} Cloudinary result
 */
const uploadFile = async (file, options = {}) => {
  if (!file.buffer) {
    throw new Error('File buffer is required');
  }

  const uploadOptions = {
    public_id: `${Date.now()}-${file.originalname.replace(/\s+/g, '-')}`,
    ...options
  };

  return uploadBuffer(file.buffer, uploadOptions);
};

/**
 * Upload multiple files
 * @param {Array} files - Array of multer file objects
 * @param {Object} options - Upload options
 * @returns {Promise<Array>} Array of Cloudinary results
 */
const uploadMultiple = async (files = [], options = {}) => {
  if (!Array.isArray(files) || files.length === 0) {
    return [];
  }

  try {
    const uploadPromises = files.map((file, index) => {
      const fileOptions = {
        ...options,
        public_id: `${Date.now()}-${index}-${file.originalname.replace(/\s+/g, '-')}`
      };
      return uploadFile(file, fileOptions);
    });

    const results = await Promise.all(uploadPromises);
    return results;
  } catch (error) {
    throw new Error(`Upload failed: ${error.message}`);
  }
};

/**
 * Delete image from Cloudinary
 * @param {String} publicId - Cloudinary public_id
 * @returns {Promise<Object>} Deletion result
 */
const deleteImage = async (publicId) => {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.destroy(publicId, (error, result) => {
      if (error) return reject(error);
      resolve(result);
    });
  });
};

/**
 * Delete multiple images
 * @param {Array<String>} publicIds - Array of public_ids
 * @returns {Promise<Array>} Array of deletion results
 */
const deleteMultiple = async (publicIds = []) => {
  if (!Array.isArray(publicIds) || publicIds.length === 0) {
    return [];
  }

  try {
    const deletePromises = publicIds.map(publicId => deleteImage(publicId));
    const results = await Promise.all(deletePromises);
    return results;
  } catch (error) {
    throw new Error(`Delete failed: ${error.message}`);
  }
};

/**
 * Extract public_id from Cloudinary URL
 * @param {String} url - Cloudinary URL
 * @returns {String} public_id
 */
const extractPublicId = (url) => {
  if (!url) return null;
  
  // Cloudinary URL format: https://res.cloudinary.com/cloud_name/image/upload/v1234567890/folder/public_id.jpg
  const match = url.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[^.]+)?$/);
  return match ? match[1] : null;
};

module.exports = {
  uploadFile,
  uploadMultiple,
  uploadBuffer,
  deleteImage,
  deleteMultiple,
  extractPublicId
};
```

---

## 🔄 BƯỚC 4: Cập nhật Multer Configuration

### 4.1. Sửa file `product-service/functions/upload.js`

**Thay đổi:** Từ `diskStorage` sang `memoryStorage` (lưu vào memory thay vì disk)

**Code mới:**

```javascript
const multer = require('multer');

// Memory storage - lưu file vào RAM để upload lên Cloudinary
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: { 
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 8 // Tối đa 8 ảnh
  },
  fileFilter: (_, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    const mimetypeOk = allowed.test(file.mimetype.toLowerCase());
    const extOk = allowed.test(file.originalname.toLowerCase());
    if (mimetypeOk && extOk) {
      return cb(null, true);
    }
    cb(new Error('Định dạng ảnh không hợp lệ. Chỉ chấp nhận: jpg, jpeg, png, gif, webp'));
  }
});

module.exports = upload;
```

---

## 📊 BƯỚC 5: Cập nhật Product Model

### 5.1. Sửa `product-service/models/productModel.js`

**Thay đổi trong `createProduct` và `updateProduct`:**

**Trước (lưu local path):**
```javascript
const fileImages = normalizeFileImages(files);
// Lưu: /uploads/timestamp-filename.jpg
```

**Sau (lưu Cloudinary URL):**
```javascript
const { uploadMultiple } = require('../functions/cloudinaryUpload');

// Trong createProduct:
const fileImages = files && files.length > 0 
  ? await uploadMultiple(files)
  : [];

// Chuyển đổi Cloudinary result thành format database
const imageRecords = fileImages.map((result, index) => ({
  image_url: result.secure_url, // Cloudinary URL
  public_id: result.public_id,  // Để xóa sau này
  alt_text: files[index].originalname,
  is_primary: index === 0 ? 1 : 0,
  sort_order: index
}));
```

**Code mẫu đầy đủ cho `createProduct`:**

```javascript
exports.createProduct = async (payload, files = []) => {
  const { uploadMultiple } = require('../functions/cloudinaryUpload');
  const baseSlug = slugify(payload.slug || payload.name);
  const slug = await ensureUniqueSlug(baseSlug);
  const now = new Date().toISOString();

  // Upload ảnh lên Cloudinary
  let cloudinaryImages = [];
  if (files && files.length > 0) {
    try {
      cloudinaryImages = await uploadMultiple(files);
    } catch (error) {
      throw new Error(`Upload ảnh thất bại: ${error.message}`);
    }
  }

  // Xử lý ảnh từ body (nếu có)
  const bodyImages = collectBodyImages(payload.images);
  
  // Merge: Cloudinary images + body images
  const mergedImages = [
    ...cloudinaryImages.map((result, index) => ({
      image_url: result.secure_url,
      public_id: result.public_id,
      alt_text: files[index]?.originalname || null,
      is_primary: index === 0 ? 1 : 0,
      sort_order: index
    })),
    ...bodyImages
  ];

  const attributes = parseAttributes(payload.attributes);
  // ... rest of the code
};
```

**Code mẫu cho `updateProduct` (xóa ảnh cũ trên Cloudinary):**

```javascript
exports.updateProduct = async (id, payload, files = []) => {
  const { uploadMultiple, deleteMultiple, extractPublicId } = require('../functions/cloudinaryUpload');
  const existing = await exports.getProductById(id);
  if (!existing) return null;

  // ... existing code ...

  await db.run('BEGIN TRANSACTION');
  try {
    // ... update product code ...

    if (shouldReplaceImages) {
      // Lấy public_ids của ảnh cũ để xóa
      const currentImages = await db.all('SELECT * FROM product_images WHERE product_id = ?', [id]);
      const publicIds = currentImages
        .map(img => extractPublicId(img.image_url))
        .filter(id => id !== null);

      // Xóa ảnh cũ trên Cloudinary
      if (publicIds.length > 0) {
        try {
          await deleteMultiple(publicIds);
        } catch (error) {
          console.warn('Không thể xóa ảnh cũ trên Cloudinary:', error.message);
        }
      }

      // Xóa records trong database
      await db.run('DELETE FROM product_images WHERE product_id = ?', [id]);

      // Upload ảnh mới
      let cloudinaryImages = [];
      if (files && files.length > 0) {
        cloudinaryImages = await uploadMultiple(files);
      }

      // Lưu ảnh mới vào database
      for (let index = 0; index < cloudinaryImages.length; index += 1) {
        const result = cloudinaryImages[index];
        await db.run(
          `INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order)
           VALUES (?, ?, ?, ?, ?)`,
          [
            id,
            result.secure_url,
            files[index]?.originalname || null,
            index === 0 ? 1 : 0,
            index
          ]
        );
      }
    }

    await db.run('COMMIT');
    return exports.getProductById(id);
  } catch (error) {
    await db.run('ROLLBACK');
    throw error;
  }
};
```

**Code mẫu cho `deleteProduct` (xóa ảnh trên Cloudinary):**

```javascript
exports.deleteProduct = async (id) => {
  const { deleteMultiple, extractPublicId } = require('../functions/cloudinaryUpload');
  
  const images = await db.all('SELECT * FROM product_images WHERE product_id = ?', [id]);
  const publicIds = images
    .map(img => extractPublicId(img.image_url))
    .filter(id => id !== null);

  await db.run('BEGIN TRANSACTION');
  try {
    await db.run('DELETE FROM product_images WHERE product_id = ?', [id]);
    await db.run('DELETE FROM product_attributes WHERE product_id = ?', [id]);
    await db.run('DELETE FROM product_reviews WHERE product_id = ?', [id]);
    const result = await db.run('DELETE FROM products WHERE id = ?', [id]);
    await db.run('COMMIT');

    // Xóa ảnh trên Cloudinary
    if (publicIds.length > 0) {
      try {
        await deleteMultiple(publicIds);
      } catch (error) {
        console.warn('Không thể xóa ảnh trên Cloudinary:', error.message);
      }
    }

    return result.changes > 0;
  } catch (error) {
    await db.run('ROLLBACK');
    throw error;
  }
};
```

---

## 🗄️ BƯỚC 6: Cập nhật Database Schema (Optional)

### 6.1. Thêm cột `public_id` vào bảng `product_images`

**Lý do:** Để dễ dàng xóa ảnh trên Cloudinary sau này

**SQL Migration:**

```sql
ALTER TABLE product_images ADD COLUMN public_id TEXT;

-- Tạo index cho public_id
CREATE INDEX IF NOT EXISTS idx_product_images_public_id ON product_images(public_id);
```

**Hoặc nếu tạo mới bảng:**

```sql
CREATE TABLE IF NOT EXISTS product_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  image_url TEXT NOT NULL,
  public_id TEXT,  -- ← Thêm cột này
  alt_text TEXT,
  is_primary INTEGER DEFAULT 0,
  sort_order INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  INDEX idx_product_id (product_id),
  INDEX idx_public_id (public_id)  -- ← Thêm index
);
```

---

## 🎯 BƯỚC 7: Cập nhật Controller (Nếu cần)

### 7.1. Controller không cần thay đổi nhiều

Controller vẫn giữ nguyên vì:
- Vẫn nhận `req.files` từ multer
- Vẫn gọi `ProductModel.createProduct(payload, req.files)`
- Model sẽ tự xử lý upload lên Cloudinary

**Chỉ cần đảm bảo:**
- Route vẫn dùng `upload.array('images', 8)`
- Error handling tốt cho trường hợp upload fail

---

## 🔐 BƯỚC 8: Security & Best Practices

### 8.1. Upload Preset (Khuyến nghị)

**Tạo Upload Preset trong Cloudinary Dashboard:**
1. Vào Settings → Upload
2. Tạo Upload Preset mới
3. Cấu hình:
   - **Signing Mode:** Unsigned (hoặc Signed nếu cần security)
   - **Folder:** products
   - **Transformation:** Auto optimize, auto format
   - **Moderation:** (Optional) Enable nếu cần kiểm duyệt ảnh

**Sử dụng trong code:**
```javascript
const uploadOptions = {
  upload_preset: process.env.CLOUDINARY_UPLOAD_PRESET,
  // ... other options
};
```

### 8.2. Image Transformation

**Tự động optimize và resize:**

```javascript
transformation: [
  {
    width: 1200,
    height: 1200,
    crop: 'limit',        // Giữ tỷ lệ, không crop
    quality: 'auto',      // Tự động optimize quality
    fetch_format: 'auto'  // Tự động chọn format tốt nhất (webp nếu browser support)
  }
]
```

**Tạo nhiều size (responsive images):**

```javascript
// Upload và tạo nhiều size
const sizes = [
  { width: 1200, height: 1200, suffix: 'large' },
  { width: 800, height: 800, suffix: 'medium' },
  { width: 400, height: 400, suffix: 'small' },
  { width: 200, height: 200, suffix: 'thumbnail' }
];

const uploadPromises = sizes.map(size => 
  uploadBuffer(buffer, {
    transformation: [{ width: size.width, height: size.height, crop: 'limit' }],
    public_id: `${baseId}_${size.suffix}`
  })
);
```

### 8.3. Error Handling

**Xử lý lỗi upload:**

```javascript
try {
  const results = await uploadMultiple(files);
} catch (error) {
  // Rollback nếu cần
  // Xóa các ảnh đã upload thành công
  // Log error
  console.error('Cloudinary upload error:', error);
  throw new Error('Không thể upload ảnh lên Cloudinary');
}
```

### 8.4. Rate Limiting

**Cloudinary có giới hạn:**
- Free plan: 25GB storage, 25GB bandwidth/month
- Upload limit: 10MB/file (có thể tăng lên 100MB với paid plan)

**Xử lý trong code:**
```javascript
limits: { 
  fileSize: 5 * 1024 * 1024, // 5MB (dưới giới hạn 10MB)
  files: 8
}
```

---

## 📋 CHECKLIST Implementation

### ✅ Setup
- [ ] Cài đặt dependencies (cloudinary, multer-storage-cloudinary)
- [ ] Tạo Cloudinary account
- [ ] Thêm environment variables vào `.env`
- [ ] Tạo `.env.example`

### ✅ Code Changes
- [ ] Tạo `functions/cloudinaryUpload.js`
- [ ] Sửa `functions/upload.js` (memoryStorage)
- [ ] Cập nhật `models/productModel.js`:
  - [ ] `createProduct` - upload lên Cloudinary
  - [ ] `updateProduct` - xóa ảnh cũ, upload ảnh mới
  - [ ] `deleteProduct` - xóa ảnh trên Cloudinary
- [ ] (Optional) Thêm cột `public_id` vào database

### ✅ Testing
- [ ] Test upload ảnh đơn
- [ ] Test upload nhiều ảnh
- [ ] Test update product (xóa ảnh cũ)
- [ ] Test delete product (xóa ảnh trên Cloudinary)
- [ ] Test error handling (file quá lớn, format không hợp lệ)
- [ ] Test với ảnh từ body (URL) và file upload

---

## 🚀 Migration từ Local sang Cloudinary

### Nếu đã có dữ liệu local:

1. **Backup database**
2. **Upload ảnh cũ lên Cloudinary:**
   ```javascript
   // Script migration
   const products = await db.all('SELECT * FROM products');
   for (const product of products) {
     const images = await db.all('SELECT * FROM product_images WHERE product_id = ?', [product.id]);
     for (const image of images) {
       if (image.image_url.startsWith('/uploads/')) {
         // Upload local file lên Cloudinary
         const localPath = path.join(__dirname, '..', image.image_url);
         const result = await cloudinary.uploader.upload(localPath, {
           folder: 'products',
           public_id: `product-${product.id}-${image.id}`
         });
         // Update database
         await db.run('UPDATE product_images SET image_url = ?, public_id = ? WHERE id = ?', 
           [result.secure_url, result.public_id, image.id]);
       }
     }
   }
   ```

---

## 💡 Tips & Tricks

### 1. **Lazy Loading Images**
Sử dụng Cloudinary URL với transformation để lazy load:
```javascript
// Thumbnail nhỏ để load nhanh
const thumbnailUrl = cloudinary.url(publicId, {
  width: 200,
  height: 200,
  crop: 'fill',
  quality: 'auto'
});

// Full size khi user click
const fullUrl = cloudinary.url(publicId, {
  width: 1200,
  height: 1200,
  crop: 'limit',
  quality: 'auto'
});
```

### 2. **Watermark**
Thêm watermark tự động:
```javascript
transformation: [
  { overlay: 'logo', width: 100, opacity: 50, gravity: 'south_east' }
]
```

### 3. **CDN Optimization**
Cloudinary tự động dùng CDN, nhưng có thể optimize thêm:
- Enable HTTP/2
- Use WebP format
- Enable auto-format detection

### 4. **Monitoring**
Theo dõi usage trong Cloudinary Dashboard:
- Storage used
- Bandwidth used
- Number of transformations
- API calls

---

## 📚 Tài liệu tham khảo

- Cloudinary Node.js SDK: https://cloudinary.com/documentation/node_integration
- Upload API: https://cloudinary.com/documentation/image_upload_api_reference
- Transformations: https://cloudinary.com/documentation/image_transformation_reference
- Best Practices: https://cloudinary.com/documentation/best_practices

---

**Chúc bạn thành công! 🎉**

