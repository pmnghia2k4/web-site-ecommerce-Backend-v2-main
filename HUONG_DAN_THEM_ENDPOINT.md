# 📝 HƯỚNG DẪN THÊM ENDPOINT MỚI

## 🎯 Tổng quan quy trình

Khi thêm endpoint mới trong kiến trúc Microservices, bạn cần làm việc ở **2 nơi**:

1. **Microservice** (ví dụ: `user-service`) - Xử lý business logic
2. **API Gateway** (`api-gateway`) - Định tuyến và middleware

---

## 📋 Quy trình 5 bước

```
Bước 1: Model (Database)     → Tạo function query database
Bước 2: Controller            → Tạo function xử lý request
Bước 3: Route (Microservice)  → Định nghĩa URL → Controller
Bước 4: Route (Gateway)        → Định tuyến từ Gateway → Microservice
Bước 5: Test                  → Test endpoint
```

---

## 🔍 Ví dụ: Endpoint "Lấy danh sách người dùng"

**Yêu cầu:** `GET /api/v1/users`

**Mục đích:** Lấy danh sách tất cả người dùng với pagination và filter

---

## 📝 BƯỚC 1: Tạo Model Function

**File:** `user-service/models/userModel.js`

### Mục đích:
- Tạo function để query database
- Xử lý logic filter, pagination

### Code:

```javascript
// user-service/models/userModel.js

exports.listUsers = async (filters = {}) => {
  // 1. Xây dựng SQL query động dựa trên filters
  let sql = 'SELECT * FROM users WHERE 1 = 1';
  const params = [];

  // 2. Thêm filter theo role
  if (filters.role) {
    sql += ' AND role = ?';
    params.push(filters.role);
  }

  // 3. Thêm filter theo status
  if (filters.status) {
    sql += ' AND status = ?';
    params.push(filters.status);
  }

  // 4. Thêm search (tìm theo tên hoặc email)
  if (filters.search) {
    sql += ' AND (LOWER(full_name) LIKE LOWER(?) OR LOWER(email) LIKE LOWER(?))';
    params.push(`%${filters.search}%`, `%${filters.search}%`);
  }

  // 5. Xử lý pagination
  const limit = Number(filters.limit) || 20;  // Mặc định 20 items/trang
  const page = Number(filters.page) || 1;      // Mặc định trang 1
  const offset = (page - 1) * limit;

  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  // 6. Thực thi query để lấy data
  const data = await db.all(sql, params);

  // 7. Đếm tổng số records (để tính pagination)
  const totalRow = await db.get(
    `SELECT COUNT(*) as total FROM users WHERE 1 = 1 ${
      filters.role ? ' AND role = ?' : ''
    }${filters.status ? ' AND status = ?' : ''}${
      filters.search ? ' AND (LOWER(full_name) LIKE LOWER(?) OR LOWER(email) LIKE LOWER(?))' : ''
    }`,
    (() => {
      const arr = [];
      if (filters.role) arr.push(filters.role);
      if (filters.status) arr.push(filters.status);
      if (filters.search) arr.push(`%${filters.search}%`, `%${filters.search}%`);
      return arr;
    })()
  );

  // 8. Trả về data và pagination info
  return {
    data,
    pagination: {
      total: totalRow?.total || 0,
      page,
      limit,
      pages: Math.ceil((totalRow?.total || 0) / limit) || 1
    }
  };
};
```

### Giải thích:
- `filters` là object chứa query parameters từ URL (ví dụ: `?role=admin&page=1`)
- Function này chỉ làm việc với database, không xử lý HTTP request/response
- Trả về object với `data` và `pagination`

---

## 📝 BƯỚC 2: Tạo Controller Function

**File:** `user-service/controllers/userController.js`

### Mục đích:
- Nhận HTTP request
- Gọi Model để lấy data
- Xử lý response (format, error handling)

### Code:

```javascript
// user-service/controllers/userController.js

const UserModel = require('../models/userModel');

exports.listUsers = async (req, res) => {
  try {
    // 1. Lấy query parameters từ URL
    // Ví dụ: GET /api/users?role=admin&page=1&limit=10
    // req.query = { role: 'admin', page: '1', limit: '10' }
    const filters = req.query;

    // 2. Gọi Model function để lấy data từ database
    const result = await UserModel.listUsers(filters);

    // 3. Sanitize data (xóa password_hash trước khi trả về)
    const sanitizedData = result.data.map(UserModel.sanitizeUser);

    // 4. Trả response thành công
    res.json({
      success: true,
      data: sanitizedData,
      pagination: result.pagination
    });
  } catch (error) {
    // 5. Xử lý lỗi nếu có
    res.status(500).json({
      success: false,
      message: 'Không thể lấy danh sách người dùng',
      error: error.message
    });
  }
};
```

### Giải thích:
- `req.query` chứa query parameters từ URL
- `req.params` chứa route parameters (ví dụ: `:id` trong `/users/:id`)
- `req.body` chứa request body (cho POST/PUT)
- Controller chỉ xử lý HTTP, không trực tiếp query database

---

## 📝 BƯỚC 3: Định nghĩa Route trong Microservice

**File:** `user-service/routes/userRoutes.js`

### Mục đích:
- Map URL path → Controller function
- Định nghĩa HTTP method (GET, POST, PUT, DELETE)

### Code:

```javascript
// user-service/routes/userRoutes.js

const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

// Route: GET /api/users
// Khi client gọi GET /api/users → gọi userController.listUsers
router.get('/', userController.listUsers);

// Các routes khác...
router.get('/:id', userController.getUserById);
router.put('/:id', userController.updateUser);
// ...

module.exports = router;
```

### Lưu ý quan trọng:
- Route này được mount tại `/api/users` trong `app.js`
- Full path sẽ là: `/api/users` (không phải `/api/v1/users`)
- Gateway sẽ rewrite path từ `/api/v1/users` → `/api/users`

### Kiểm tra trong `app.js`:

```javascript
// user-service/app.js
const userRoutes = require('./routes/userRoutes');

// Mount routes tại /api/users
app.use('/api/users', userRoutes);
```

---

## 📝 BƯỚC 4: Định nghĩa Route trong Gateway

**File:** `api-gateway/routes/user.js`

### Mục đích:
- Nhận request từ client tại `/api/v1/users`
- Áp dụng middleware (auth, cache, validation)
- Proxy request đến microservice

### Code:

```javascript
// api-gateway/routes/user.js

const express = require('express');
const router = express.Router();
const { createProxyMiddleware } = require('http-proxy-middleware');
const authMiddleware = require('../middlewares/auth');
const { cacheMiddleware } = require('../middlewares/cache');

// Proxy configuration
const userDataProxy = createProxyMiddleware({
  target: process.env.USER_SERVICE_URL || 'http://localhost:3001',
  changeOrigin: true,
  pathRewrite: (path) => {
    // Rewrite: /api/v1/users → /api/users
    return path.replace(/^\/api\/v1\/users/, '/api/users');
  }
});

// Route: GET /api/v1/users
// - authMiddleware: Yêu cầu đăng nhập (cần JWT token)
// - cacheMiddleware(60): Cache response 60 giây
// - userDataProxy: Forward request đến user-service
router.get('/', authMiddleware, cacheMiddleware(60), userDataProxy);
```

### Giải thích:
- **Public route** (không cần auth): Không có `authMiddleware`
- **Protected route** (cần auth): Có `authMiddleware`
- **Cache**: Dùng cho GET requests để tăng performance

### Ví dụ các loại route:

```javascript
// Public route (không cần auth)
router.get('/public-endpoint', cacheMiddleware(60), userDataProxy);

// Protected route (cần auth)
router.get('/protected-endpoint', authMiddleware, cacheMiddleware(60), userDataProxy);

// Protected route không cache
router.post('/create', authMiddleware, userDataProxy);
```

---

## 📝 BƯỚC 5: Test Endpoint

### 5.1. Test với Postman

**Request:**
```
Method: GET
URL: http://localhost:3000/api/v1/users
Headers:
  Authorization: Bearer <your-jwt-token>
  Content-Type: application/json
Query Params (optional):
  role: admin
  page: 1
  limit: 10
  search: john
```

**Expected Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "username": "admin",
      "email": "admin@example.com",
      "full_name": "Admin User",
      "role": "admin",
      "status": "active"
    },
    // ... more users
  ],
  "pagination": {
    "total": 50,
    "page": 1,
    "limit": 10,
    "pages": 5
  }
}
```

### 5.2. Test với cURL

```bash
# Test với token
curl -X GET "http://localhost:3000/api/v1/users?page=1&limit=10" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json"

# Test với filter
curl -X GET "http://localhost:3000/api/v1/users?role=admin&status=active" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 5.3. Test Error Cases

```bash
# Test không có token (should return 401)
curl -X GET "http://localhost:3000/api/v1/users"

# Test với token invalid
curl -X GET "http://localhost:3000/api/v1/users" \
  -H "Authorization: Bearer invalid_token"
```

---

## 🎯 VÍ DỤ HOÀN CHỈNH: Endpoint mới "Lấy người dùng theo email"

**Yêu cầu:** `GET /api/v1/users/email/:email`

### Bước 1: Model (đã có sẵn)

```javascript
// user-service/models/userModel.js
exports.findByEmail = (email) => 
  db.get('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [email]);
```

### Bước 2: Controller

```javascript
// user-service/controllers/userController.js
exports.getUserByEmail = async (req, res) => {
  try {
    // Lấy email từ route parameter
    const email = req.params.email;
    
    // Gọi Model
    const user = await UserModel.findByEmail(email);
    
    // Kiểm tra user có tồn tại không
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'Không tìm thấy người dùng' 
      });
    }
    
    // Trả về user (đã sanitize)
    res.json({ 
      success: true, 
      data: UserModel.sanitizeUser(user) 
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy người dùng theo email',
      error: error.message
    });
  }
};
```

### Bước 3: Route trong Microservice

```javascript
// user-service/routes/userRoutes.js
router.get('/email/:email', userController.getUserByEmail);
```

**Lưu ý:** Route này phải đặt **TRƯỚC** route `/:id` để tránh conflict:
```javascript
// ✅ ĐÚNG - Route cụ thể trước
router.get('/email/:email', userController.getUserByEmail);
router.get('/:id', userController.getUserById);

// ❌ SAI - Route generic trước sẽ match /email/john@example.com
router.get('/:id', userController.getUserById);
router.get('/email/:email', userController.getUserByEmail);
```

### Bước 4: Route trong Gateway

```javascript
// api-gateway/routes/user.js
router.get('/email/:email', authMiddleware, cacheMiddleware(60), userDataProxy);
```

### Bước 5: Test

```bash
curl -X GET "http://localhost:3000/api/v1/users/email/admin@example.com" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 📋 CHECKLIST Khi thêm endpoint mới

### ✅ Bước 1: Model
- [ ] Tạo function trong Model file
- [ ] Function nhận parameters cần thiết
- [ ] Function trả về data hoặc error
- [ ] Xử lý SQL injection (dùng parameterized queries)

### ✅ Bước 2: Controller
- [ ] Tạo function trong Controller file
- [ ] Lấy data từ `req.params`, `req.query`, hoặc `req.body`
- [ ] Gọi Model function
- [ ] Xử lý error với try-catch
- [ ] Trả response với format nhất quán: `{ success, data, message }`
- [ ] Sanitize sensitive data (password, etc.)

### ✅ Bước 3: Route (Microservice)
- [ ] Thêm route trong routes file
- [ ] Chọn đúng HTTP method (GET, POST, PUT, DELETE)
- [ ] Đặt route cụ thể trước route generic (ví dụ: `/email/:email` trước `/:id`)
- [ ] Import controller đúng

### ✅ Bước 4: Route (Gateway)
- [ ] Thêm route trong gateway routes file
- [ ] Quyết định: Public hay Protected?
  - [ ] Nếu Protected: thêm `authMiddleware`
  - [ ] Nếu Public: không cần `authMiddleware`
- [ ] Thêm cache nếu là GET request: `cacheMiddleware(seconds)`
- [ ] Sử dụng đúng proxy (userDataProxy, productServiceProxy, etc.)

### ✅ Bước 5: Test
- [ ] Test success case
- [ ] Test error cases (404, 401, 500)
- [ ] Test với query parameters (nếu có)
- [ ] Test với authentication (nếu là protected route)
- [ ] Test pagination (nếu có)

---

## 🔑 Các Pattern thường gặp

### Pattern 1: GET List với Filter

```javascript
// Controller
exports.listItems = async (req, res) => {
  const filters = req.query;  // ?role=admin&status=active
  const result = await Model.listItems(filters);
  res.json({ success: true, data: result.data, pagination: result.pagination });
};

// Route
router.get('/', controller.listItems);
```

### Pattern 2: GET by ID

```javascript
// Controller
exports.getItemById = async (req, res) => {
  const id = req.params.id;
  const item = await Model.findById(id);
  if (!item) return res.status(404).json({ success: false, message: 'Not found' });
  res.json({ success: true, data: item });
};

// Route
router.get('/:id', controller.getItemById);
```

### Pattern 3: POST Create

```javascript
// Controller
exports.createItem = async (req, res) => {
  // Validate input
  if (!req.body.name) {
    return res.status(400).json({ success: false, message: 'Name is required' });
  }
  
  const item = await Model.create(req.body);
  res.status(201).json({ success: true, data: item });
};

// Route
router.post('/', controller.createItem);
```

### Pattern 4: PUT Update

```javascript
// Controller
exports.updateItem = async (req, res) => {
  const id = req.params.id;
  const item = await Model.update(id, req.body);
  if (!item) return res.status(404).json({ success: false, message: 'Not found' });
  res.json({ success: true, data: item });
};

// Route
router.put('/:id', controller.updateItem);
```

### Pattern 5: DELETE

```javascript
// Controller
exports.deleteItem = async (req, res) => {
  const id = req.params.id;
  const deleted = await Model.delete(id);
  if (!deleted) return res.status(404).json({ success: false, message: 'Not found' });
  res.json({ success: true, message: 'Deleted successfully' });
};

// Route
router.delete('/:id', controller.deleteItem);
```

---

## 🚨 Lỗi thường gặp và cách fix

### Lỗi 1: Route không hoạt động

**Triệu chứng:** 404 Not Found

**Nguyên nhân:**
- Route chưa được mount trong `app.js`
- Path không khớp
- Route generic (`/:id`) đặt trước route cụ thể

**Cách fix:**
```javascript
// ✅ ĐÚNG - Route cụ thể trước
router.get('/email/:email', controller.getByEmail);
router.get('/:id', controller.getById);

// ❌ SAI
router.get('/:id', controller.getById);
router.get('/email/:email', controller.getByEmail);
```

### Lỗi 2: 401 Unauthorized

**Triệu chứng:** Gateway trả về 401

**Nguyên nhân:**
- Route là protected nhưng không có token
- Token invalid hoặc expired

**Cách fix:**
- Thêm `Authorization: Bearer <token>` header
- Hoặc bỏ `authMiddleware` nếu route là public

### Lỗi 3: 503 Service Unavailable

**Triệu chứng:** Gateway trả về 503

**Nguyên nhân:**
- Microservice chưa chạy
- URL trong proxy config sai

**Cách fix:**
- Kiểm tra microservice đã chạy chưa
- Kiểm tra `USER_SERVICE_URL` trong `.env`

### Lỗi 4: Response format không nhất quán

**Triệu chứng:** Frontend không parse được response

**Cách fix:**
- Luôn trả về format: `{ success: true/false, data: ..., message: ... }`
- Dùng HTTP status codes đúng (200, 201, 400, 404, 500)

---

## 💡 Tips & Best Practices

1. **Luôn validate input** trước khi xử lý
2. **Sanitize sensitive data** (password, token) trước khi trả về
3. **Dùng try-catch** trong Controller để handle errors
4. **Trả HTTP status codes đúng:**
   - 200: Success
   - 201: Created
   - 400: Bad Request
   - 401: Unauthorized
   - 404: Not Found
   - 500: Server Error
5. **Log errors** để debug dễ hơn
6. **Test cả success và error cases**
7. **Document endpoint** trong README hoặc API docs

---

## 📚 Tài liệu tham khảo

- Xem file `HUONG_DAN_ENDPOINT.md` để hiểu rõ hơn về kiến trúc
- Xem các file controller/model hiện có để học pattern
- Express.js Router: https://expressjs.com/en/guide/routing.html

---

## 🎓 Bài tập thực hành

Thử tạo endpoint mới: **"Lấy danh sách đơn hàng của user"**

**Yêu cầu:**
- Endpoint: `GET /api/v1/orders/user/:userId`
- Cần authentication
- Có pagination
- Filter theo status (optional)

**Gợi ý:**
1. Tạo `listOrdersByUser` trong `order-service/models/orderModel.js`
2. Tạo `listUserOrders` trong `order-service/controllers/orderController.js`
3. Thêm route trong `order-service/routes/orderRoutes.js`
4. Thêm route trong `api-gateway/routes/order.js`
5. Test với Postman

---

Chúc bạn thành công! 🚀

