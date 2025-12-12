# 📚 HƯỚNG DẪN CƠ CHẾ ENDPOINT TRONG MICROSERVICES

> 📝 **Xem thêm:** [Hướng dẫn chi tiết cách thêm endpoint mới](./HUONG_DAN_THEM_ENDPOINT.md)

## 🏗️ Tổng quan kiến trúc

Dự án này sử dụng kiến trúc **Microservices** với **API Gateway Pattern**:

```
Client (Frontend/Postman)
    ↓
API Gateway (Port 3000)
    ↓
Microservices:
  - User Service (Port 3001)
  - Product Service (Port 3002)
  - Order Service (Port 3003)
  - Payment Service (Port 3004)
  - Notification Service (Port 3005)
```

---

## 🔄 Luồng xử lý request

### 1. Client gửi request
```
POST http://localhost:3000/api/v1/users/login
Body: { "email": "...", "password": "..." }
```

### 2. API Gateway nhận request
- File: `api-gateway/server.js`
- Route: `/api/v1/users/*` → được định tuyến đến `routes/user.js`

### 3. Gateway xử lý middleware
- **CORS**: Cho phép cross-origin requests
- **Body Parser**: Parse JSON body
- **Rate Limiting**: Giới hạn số request
- **Authentication**: Kiểm tra JWT token (cho protected routes)
- **Validation**: Validate dữ liệu đầu vào
- **Cache**: Cache response (cho GET requests)

### 4. Gateway proxy đến Microservice
- Sử dụng `http-proxy-middleware` để forward request
- Rewrite path: `/api/v1/users/login` → `/api/auth/login`
- Forward đến: `http://localhost:3001/api/auth/login`

### 5. Microservice xử lý
- File: `user-service/app.js` → định tuyến đến `routes/authRoutes.js`
- Route: `/api/auth/login` → gọi `authController.login`
- Controller xử lý logic và trả response

### 6. Response quay lại Client
- Microservice → Gateway → Client

---

## 📁 Cấu trúc file trong mỗi Microservice

Mỗi microservice có cấu trúc giống nhau:

```
service-name/
├── server.js          # Khởi động server (listen port)
├── app.js             # Cấu hình Express app và routes
├── routes/            # Định nghĩa routes
│   └── xxxRoutes.js   # Map URL → Controller
├── controllers/       # Business logic
│   └── xxxController.js
├── models/            # Database operations
│   └── xxxModel.js
└── config/            # Cấu hình (database, etc.)
```

---

## 🔍 Ví dụ chi tiết: Endpoint Login

### Bước 1: API Gateway Route (`api-gateway/routes/user.js`)

```javascript
// Route: POST /api/v1/users/login
router.post('/login', 
  validate(schemas.login),  // Validate input
  authProxy                  // Proxy đến user-service
);
```

**Giải thích:**
- Client gọi: `POST /api/v1/users/login`
- Gateway nhận request tại route này
- `validate()` kiểm tra dữ liệu (email, password có đúng format không)
- `authProxy` là proxy middleware forward request đến user-service

### Bước 2: Proxy Configuration

```javascript
const authProxy = createProxyMiddleware({
  target: 'http://localhost:3001',  // User service URL
  pathRewrite: (path) => {
    // Chuyển /api/v1/users/login → /api/auth/login
    return path.replace(/^\/api\/v1\/users/, '/api/auth');
  }
});
```

**Giải thích:**
- Gateway rewrite path từ `/api/v1/users/login` → `/api/auth/login`
- Forward request đến `http://localhost:3001/api/auth/login`

### Bước 3: User Service Route (`user-service/routes/authRoutes.js`)

```javascript
router.post('/login', authController.login);
```

**Giải thích:**
- User service nhận request tại `/api/auth/login`
- Gọi function `login` trong `authController`

### Bước 4: Controller Logic (`user-service/controllers/authController.js`)

```javascript
exports.login = async (req, res) => {
  // 1. Validate input
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ ... });
  }

  // 2. Tìm user trong database
  const user = await UserModel.findByEmail(email);
  
  // 3. Kiểm tra password
  const isValid = await comparePassword(password, user.password_hash);
  
  // 4. Tạo JWT token
  const token = signToken({ id: user.id, email: user.email });
  
  // 5. Trả response
  res.json({
    success: true,
    message: 'Đăng nhập thành công',
    data: { user, token }
  });
};
```

**Giải thích:**
- Controller chứa business logic
- Gọi Model để truy vấn database
- Xử lý logic (hash password, tạo token)
- Trả response về client

---

## 🛡️ Protected Routes (Cần Authentication)

### Ví dụ: GET /api/v1/users/me

### Bước 1: Gateway Route

```javascript
router.get('/me', 
  authMiddleware,        // Kiểm tra JWT token
  cacheMiddleware(60),   // Cache 60 giây
  userDataProxy          // Proxy đến user-service
);
```

**Giải thích:**
- `authMiddleware`: Kiểm tra header `Authorization: Bearer <token>`
- Nếu không có token hoặc token invalid → trả 401
- Nếu hợp lệ → tiếp tục

### Bước 2: Auth Middleware (`api-gateway/middlewares/auth.js`)

```javascript
module.exports = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;  // Lưu user info vào request
    next();              // Cho phép tiếp tục
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};
```

**Giải thích:**
- Lấy token từ header
- Verify token với JWT_SECRET
- Nếu hợp lệ → lưu user info vào `req.user` và gọi `next()`
- Nếu không hợp lệ → trả 401

---

## 📝 Cách tạo endpoint mới

### Ví dụ: Tạo endpoint GET /api/v1/products/:id/reviews

### Bước 1: Tạo Controller Function

File: `product-service/controllers/reviewController.js`

```javascript
exports.listReviews = async (req, res) => {
  try {
    // Lấy productId từ URL params
    const productId = req.params.productId;
    
    // Gọi Model để lấy reviews
    const reviews = await ReviewModel.getReviewsByProduct(productId);
    
    // Trả response
    res.json({ 
      success: true, 
      data: reviews 
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy reviews',
      error: error.message
    });
  }
};
```

### Bước 2: Định nghĩa Route trong Microservice

File: `product-service/routes/productRoutes.js`

```javascript
const reviewController = require('../controllers/reviewController');

// Route: GET /api/products/:productId/reviews
router.get('/:productId/reviews', reviewController.listReviews);
```

**Lưu ý:** Route này được mount tại `/api/products` trong `app.js`, nên full path là:
- `/api/products/:productId/reviews`

### Bước 3: Định nghĩa Route trong Gateway

File: `api-gateway/routes/product.js`

```javascript
// Public route (không cần auth)
router.get('/:id/reviews', productServiceProxy);
```

**Lưu ý:** 
- Gateway route mount tại `/api/v1/products`
- Full path client gọi: `/api/v1/products/:id/reviews`
- Gateway proxy đến: `/api/products/:id/reviews` (tự động rewrite)

---

## 🔑 Các loại Route

### 1. Public Routes (Không cần auth)

```javascript
// api-gateway/routes/product.js
router.get('/', productServiceProxy);  // GET /api/v1/products
router.get('/:id', productServiceProxy);  // GET /api/v1/products/:id
```

### 2. Protected Routes (Cần auth)

```javascript
// api-gateway/routes/product.js
router.use(authMiddleware);  // Áp dụng cho tất cả routes phía dưới

router.post('/', productServiceProxy);  // POST /api/v1/products
router.put('/:id', productServiceProxy);  // PUT /api/v1/products/:id
router.delete('/:id', productServiceProxy);  // DELETE /api/v1/products/:id
```

### 3. Mixed Routes (Một số cần auth, một số không)

```javascript
// Public routes trước
router.get('/', productServiceProxy);
router.get('/:id', productServiceProxy);

// Sau đó mới apply auth middleware
router.use(authMiddleware);

// Các routes sau đây cần auth
router.post('/', productServiceProxy);
router.put('/:id', productServiceProxy);
```

---

## 🎯 Path Rewriting trong Gateway

Gateway tự động rewrite path khi proxy:

| Client gọi | Gateway nhận | Rewrite thành | Forward đến Service |
|------------|--------------|---------------|---------------------|
| `/api/v1/users/login` | `/api/v1/users/login` | `/api/auth/login` | `http://localhost:3001/api/auth/login` |
| `/api/v1/users/me` | `/api/v1/users/me` | `/api/users/me` | `http://localhost:3001/api/users/me` |
| `/api/v1/products` | `/api/v1/products` | `/api/products` | `http://localhost:3002/api/products` |
| `/api/v1/products/:id` | `/api/v1/products/123` | `/api/products/123` | `http://localhost:3002/api/products/123` |

---

## 📋 Checklist khi tạo endpoint mới

- [ ] **1. Tạo Model function** (nếu cần query database)
  - File: `service-name/models/xxxModel.js`
  - Function: `exports.getXxx = async (params) => { ... }`

- [ ] **2. Tạo Controller function**
  - File: `service-name/controllers/xxxController.js`
  - Function: `exports.actionName = async (req, res) => { ... }`
  - Gọi Model, xử lý logic, trả response

- [ ] **3. Định nghĩa Route trong Microservice**
  - File: `service-name/routes/xxxRoutes.js`
  - `router.get('/path', controller.actionName)`

- [ ] **4. Định nghĩa Route trong Gateway**
  - File: `api-gateway/routes/xxx.js`
  - Quyết định: Public hay Protected?
  - Nếu Protected: thêm `authMiddleware`
  - Thêm `productServiceProxy` (hoặc proxy tương ứng)

- [ ] **5. Test endpoint**
  - Dùng Postman hoặc curl
  - Test cả success case và error cases

---

## 🔧 Các Middleware quan trọng

### 1. Authentication Middleware
```javascript
// api-gateway/middlewares/auth.js
// Kiểm tra JWT token trong header Authorization
```

### 2. Validation Middleware
```javascript
// api-gateway/middlewares/validate.js
// Validate request body theo schema
router.post('/register', validate(schemas.register), authProxy);
```

### 3. Cache Middleware
```javascript
// api-gateway/middlewares/cache.js
// Cache GET requests để tăng performance
router.get('/', cacheMiddleware(300), productServiceProxy);  // Cache 5 phút
```

### 4. Rate Limiting
```javascript
// api-gateway/middlewares/rate-limit.js
// Giới hạn số request từ một IP
```

---

## 💡 Best Practices

1. **Luôn validate input** ở Gateway trước khi forward
2. **Sử dụng try-catch** trong Controller để handle errors
3. **Trả response format nhất quán:**
   ```javascript
   {
     success: true/false,
     message: "...",
     data: {...}
   }
   ```
4. **Sử dụng HTTP status codes đúng:**
   - 200: Success
   - 201: Created
   - 400: Bad Request (validation error)
   - 401: Unauthorized (chưa login)
   - 403: Forbidden (không có quyền)
   - 404: Not Found
   - 500: Server Error

5. **Log errors** để debug dễ hơn
6. **Cache GET requests** để tăng performance
7. **Sanitize user input** trước khi lưu database

---

## 🚀 Ví dụ hoàn chỉnh: Tạo endpoint mới

### Yêu cầu: Tạo endpoint `GET /api/v1/products/:id/reviews?status=approved`

#### Bước 1: Model (nếu chưa có)
File: `product-service/models/reviewModel.js`
```javascript
exports.getReviewsByProduct = async (productId, status = null) => {
  return new Promise((resolve, reject) => {
    let sql = 'SELECT * FROM reviews WHERE product_id = ?';
    let params = [productId];
    
    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }
    
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};
```

#### Bước 2: Controller
File: `product-service/controllers/reviewController.js`
```javascript
exports.listReviews = async (req, res) => {
  try {
    const productId = req.params.productId;
    const status = req.query.status;  // Lấy từ query string
    
    const reviews = await ReviewModel.getReviewsByProduct(productId, status);
    
    res.json({ 
      success: true, 
      data: reviews 
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy danh sách đánh giá',
      error: error.message
    });
  }
};
```

#### Bước 3: Route trong Microservice
File: `product-service/routes/productRoutes.js`
```javascript
const reviewController = require('../controllers/reviewController');

router.get('/:productId/reviews', reviewController.listReviews);
```

#### Bước 4: Route trong Gateway
File: `api-gateway/routes/product.js`
```javascript
// Public route (không cần auth để xem reviews)
router.get('/:id/reviews', cacheMiddleware(300), productServiceProxy);
```

#### Bước 5: Test
```bash
# Test với Postman hoặc curl
GET http://localhost:3000/api/v1/products/1/reviews
GET http://localhost:3000/api/v1/products/1/reviews?status=approved
```

---

## ❓ FAQ

**Q: Tại sao cần Gateway?**
A: Gateway tập trung xử lý authentication, validation, caching, rate limiting. Các microservice chỉ tập trung vào business logic.

**Q: Có thể gọi trực tiếp microservice không?**
A: Có, nhưng không nên. Gateway cung cấp security và các tính năng cross-cutting.

**Q: Làm sao biết route nào cần auth?**
A: Xem trong `api-gateway/routes/xxx.js`, routes sau `router.use(authMiddleware)` cần auth.

**Q: Làm sao debug khi endpoint không hoạt động?**
A: 
1. Kiểm tra Gateway có nhận request không (xem logs)
2. Kiểm tra path rewrite có đúng không
3. Kiểm tra microservice có chạy không
4. Kiểm tra route trong microservice có đúng không
5. Kiểm tra controller có lỗi không

---

## 📚 Tài liệu tham khảo

- Express.js Router: https://expressjs.com/en/guide/routing.html
- http-proxy-middleware: https://github.com/chimurai/http-proxy-middleware
- JWT Authentication: https://jwt.io/


