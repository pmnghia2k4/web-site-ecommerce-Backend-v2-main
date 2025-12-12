# Hướng Dẫn Tạo API Upload Avatar Cho User

Tài liệu này mô tả chi tiết các bước đã thực hiện để tạo API upload avatar cho user trong hệ thống e-commerce microservices.

---

## 📋 Tổng Quan

API upload avatar cho phép user upload ảnh đại diện của họ lên server. Flow hoạt động:
1. Client gửi file ảnh qua API Gateway
2. API Gateway proxy request tới User Service
3. User Service nhận file, lưu vào thư mục `upload/`
4. User Service cập nhật `avatar_url` trong database
5. Client có thể truy cập ảnh qua URL static

---

## 🔧 Các Bước Thực Hiện

### **Bước 1: Tạo Middleware Upload (Multer)**

**File:** `user-service/functions/upload.js`

**Mục đích:** Tạo middleware để xử lý upload file sử dụng thư viện `multer`.

**Giải thích chi tiết:**

```javascript
const fs = require('fs');
const path = require('path');
const multer = require('multer');

// 1. Xác định thư mục lưu file
const uploadDir = path.join(__dirname, '..', 'upload');

// 2. Tạo thư mục nếu chưa tồn tại
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
```

- **`path.join(__dirname, '..', 'upload')`**: Tạo đường dẫn tuyệt đối tới thư mục `upload/` trong `user-service`
- **`fs.existsSync()` + `fs.mkdirSync()`**: Đảm bảo thư mục tồn tại trước khi upload

```javascript
// 3. Cấu hình storage: nơi lưu file và cách đặt tên file
const storage = multer.diskStorage({
  destination: (_, __, cb) => {
    cb(null, uploadDir); // Lưu vào thư mục upload/
  },
  filename: (_, file, cb) => {
    const timestamp = Date.now(); // Thêm timestamp để tránh trùng tên
    const safeName = file.originalname.replace(/\s+/g, '-'); // Thay khoảng trắng bằng dấu gạch ngang
    cb(null, `${timestamp}-${safeName}`); // Tên file: 1733149654321-avatar.png
  }
});
```

- **`multer.diskStorage()`**: Lưu file vào disk (không phải memory)
- **`destination`**: Chỉ định thư mục lưu file
- **`filename`**: Đặt tên file với timestamp để tránh trùng lặp

```javascript
// 4. Cấu hình multer với các giới hạn và validation
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // Giới hạn 5MB
  fileFilter: (_, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/; // Chỉ cho phép các định dạng này
    const mimetypeOk = allowed.test(file.mimetype.toLowerCase());
    const extOk = allowed.test(path.extname(file.originalname).toLowerCase());
    if (mimetypeOk && extOk) {
      return cb(null, true); // File hợp lệ
    }
    cb(new Error('Định dạng ảnh không hợp lệ')); // File không hợp lệ
  }
});
```

- **`limits.fileSize`**: Giới hạn kích thước file tối đa 5MB
- **`fileFilter`**: Kiểm tra định dạng file (chỉ cho phép ảnh: jpeg, jpg, png, gif, webp)
- **`mimetype`**: Kiểm tra Content-Type của file
- **`extname`**: Kiểm tra extension của file

**Export middleware:**
```javascript
module.exports = upload;
```

---

### **Bước 2: Cấu Hình Serve Static Files**

**File:** `user-service/app.js`

**Mục đích:** Cho phép client truy cập ảnh avatar đã upload qua URL.

**Giải thích:**

```javascript
const path = require('path');

// Serve uploaded avatars statically
app.use('/uploads', express.static(path.join(__dirname, 'upload')));
```

- **`express.static()`**: Middleware của Express để serve static files
- **`/uploads`**: URL path mà client sẽ truy cập (ví dụ: `http://localhost:3001/uploads/avatar.png`)
- **`path.join(__dirname, 'upload')`**: Đường dẫn tới thư mục chứa file thực tế

**Ví dụ:** 
- File lưu tại: `user-service/upload/1733149654321-avatar.png`
- Client truy cập: `http://localhost:3001/uploads/1733149654321-avatar.png`

---

### **Bước 3: Tạo Controller Upload Avatar**

**File:** `user-service/controllers/userController.js`

**Mục đích:** Xử lý logic upload avatar: nhận file, lưu URL vào database.

**Giải thích chi tiết:**

```javascript
exports.updateAvatar = async (req, res) => {
  try {
    const userId = req.params.id;

    // 1. Kiểm tra user có tồn tại không
    const user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người dùng'
      });
    }

    // 2. Kiểm tra có file được upload không
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng upload file avatar'
      });
    }
```

- **`req.params.id`**: Lấy `id` từ URL (ví dụ: `/api/users/1/avatar` → `id = 1`)
- **`req.file`**: Object chứa thông tin file đã upload (do multer tạo ra)
  - `req.file.filename`: Tên file đã lưu (ví dụ: `1733149654321-avatar.png`)
  - `req.file.path`: Đường dẫn đầy đủ tới file
  - `req.file.size`: Kích thước file

```javascript
    // 3. Tạo URL để lưu vào database
    const avatarUrl = `/uploads/${req.file.filename}`;

    // 4. Cập nhật avatar_url trong database
    const updatedUser = await UserModel.updateUser(userId, { avatar_url: avatarUrl });

    // 5. Trả về kết quả
    res.json({
      success: true,
      message: 'Cập nhật avatar thành công',
      data: UserModel.sanitizeUser(updatedUser)
    });
```

- **`avatarUrl`**: Lưu đường dẫn tương đối `/uploads/filename` vào database
- **`UserModel.updateUser()`**: Cập nhật cột `avatar_url` trong bảng `users`
- **`UserModel.sanitizeUser()`**: Loại bỏ thông tin nhạy cảm (như password) trước khi trả về

```javascript
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể cập nhật avatar',
      error: error.message
    });
  }
};
```

---

### **Bước 4: Tạo Route Upload Avatar**

**File:** `user-service/routes/userRoutes.js`

**Mục đích:** Định nghĩa endpoint và áp dụng middleware upload.

**Giải thích:**

```javascript
const upload = require('../functions/upload');

// Upload avatar (field name: avatar)
router.put('/:id/avatar', upload.single('avatar'), userController.updateAvatar);
```

- **`PUT /:id/avatar`**: Endpoint để upload avatar cho user có `id`
- **`upload.single('avatar')`**: Middleware multer xử lý 1 file với field name là `avatar`
  - `single()`: Chỉ nhận 1 file
  - `'avatar'`: Tên field trong form-data mà client gửi lên
- **`userController.updateAvatar`**: Controller xử lý sau khi file đã được upload

**Lưu ý:** Thứ tự middleware quan trọng:
1. `upload.single('avatar')` chạy trước → xử lý file upload
2. `userController.updateAvatar` chạy sau → nhận `req.file` đã được xử lý

---

### **Bước 5: Cấu Hình API Gateway**

**File:** `api-gateway/routes/user.js`

**Mục đích:** Expose endpoint upload avatar qua API Gateway và xử lý proxy đúng cách.

**Vấn đề:** 
- `proxyHelper` mặc định chuyển body thành JSON → làm hỏng multipart/form-data
- Cần tạo proxy riêng cho upload file **không dùng** `proxyHelper`

**Giải thích:**

```javascript
// Proxy cho avatar upload (KHÔNG dùng proxyHelper)
const avatarProxy = createProxyMiddleware({
  target: process.env.USER_SERVICE_URL || 'http://localhost:3001',
  changeOrigin: true,
  pathRewrite: (path) => {
    return path.replace(/^\/api\/v1\/users/, '/api/users');
  },
  logLevel: 'debug'
  // KHÔNG spread ...proxyHelper
});
```

- **`target`**: Địa chỉ User Service
- **`changeOrigin: true`**: Thay đổi header `Host` để phù hợp với target
- **`pathRewrite`**: Chuyển đổi path:
  - Client gọi: `/api/v1/users/1/avatar`
  - Proxy tới: `/api/users/1/avatar`
- **Không dùng `proxyHelper`**: Để giữ nguyên multipart/form-data stream

```javascript
// Route với auth middleware
router.put('/:id/avatar', authMiddleware, avatarProxy);
```

- **`authMiddleware`**: Kiểm tra JWT token trước khi proxy
- **`avatarProxy`**: Proxy request tới User Service

---

### **Bước 6: Thêm Dependency Multer**

**File:** `user-service/package.json`

**Mục đích:** Thêm thư viện `multer` vào dependencies.

**Giải thích:**

```json
{
  "dependencies": {
    ...
    "multer": "^1.4.5-lts.1"
  }
}
```

**Cài đặt:**
```bash
cd user-service
npm install multer
```

---

## 📝 Tóm Tắt Flow Hoạt Động

1. **Client** gửi request `PUT /api/v1/users/1/avatar` với file trong form-data
2. **API Gateway** nhận request, kiểm tra JWT token
3. **API Gateway** proxy request tới User Service (giữ nguyên multipart/form-data)
4. **User Service** nhận request tại route `PUT /api/users/1/avatar`
5. **Multer middleware** (`upload.single('avatar')`) xử lý file:
   - Validate định dạng và kích thước
   - Lưu file vào `user-service/upload/`
   - Tạo `req.file` object
6. **Controller** (`updateAvatar`) nhận `req.file`:
   - Lấy `req.file.filename`
   - Tạo URL: `/uploads/${filename}`
   - Cập nhật `avatar_url` trong database
   - Trả về user đã cập nhật
7. **Client** nhận response với `avatar_url` mới
8. **Client** có thể truy cập ảnh qua: `http://localhost:3001/uploads/filename.png`

---

## 🧪 Test API Với Postman

### **1. Lấy JWT Token:**
- **Method:** `POST`
- **URL:** `http://localhost:3000/api/v1/users/login`
- **Body (JSON):**
```json
{
  "email": "user@example.com",
  "password": "123456"
}
```
- Copy `token` từ response

### **2. Upload Avatar:**
- **Method:** `PUT`
- **URL:** `http://localhost:3000/api/v1/users/1/avatar` (thay `1` bằng user id)
- **Headers:**
  - `Authorization: Bearer <TOKEN>`
- **Body:**
  - Chọn tab **`form-data`**
  - Key: `avatar` (Type: **File**)
  - Value: Chọn file ảnh (.jpg, .png, ...)

### **3. Response mong đợi:**
```json
{
  "success": true,
  "message": "Cập nhật avatar thành công",
  "data": {
    "id": 1,
    "username": "user123",
    "email": "user@example.com",
    "avatar_url": "/uploads/1733149654321-avatar.png",
    ...
  }
}
```

### **4. Xem ảnh:**
- Mở trình duyệt: `http://localhost:3001/uploads/1733149654321-avatar.png`

---

## ⚠️ Lưu Ý Quan Trọng

1. **File Size Limit:** Tối đa 5MB (có thể thay đổi trong `upload.js`)
2. **File Format:** Chỉ chấp nhận: jpeg, jpg, png, gif, webp
3. **Authentication:** Cần JWT token để upload
4. **Path Rewrite:** API Gateway tự động chuyển `/api/v1/users` → `/api/users`
5. **Static Files:** Ảnh được serve qua `/uploads` path
6. **Database:** `avatar_url` lưu đường dẫn tương đối `/uploads/filename`

---

## 🔄 Cải Tiến Có Thể Thực Hiện

1. **Cloudinary Integration:** Upload lên Cloudinary thay vì lưu local
2. **Image Resize:** Tự động resize ảnh về kích thước chuẩn
3. **Delete Old Avatar:** Xóa file avatar cũ khi upload avatar mới
4. **Validation User ID:** Kiểm tra user chỉ upload avatar của chính mình
5. **Rate Limiting:** Giới hạn số lần upload trong một khoảng thời gian

---

## 📚 Tài Liệu Tham Khảo

- [Multer Documentation](https://github.com/expressjs/multer)
- [Express Static Files](https://expressjs.com/en/starter/static-files.html)
- [http-proxy-middleware](https://github.com/chimurai/http-proxy-middleware)


