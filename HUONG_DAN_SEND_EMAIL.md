# HƯỚNG DẪN CHỨC NĂNG GỬI EMAIL HÓA ĐƠN

## 📧 Tổng Quan

Hệ thống đã được cấu hình để gửi email tự động đến khách hàng khi có đơn hàng mới. Có 2 loại email:

1. **Email xác nhận đơn hàng** - Gửi ngay khi đơn hàng được tạo
2. **Email hóa đơn chi tiết** - Gửi hóa đơn đầy đủ với chi tiết sản phẩm, giá cả, v.v.

---

## 🔧 CẤU HÌNH

### Bước 1: Cài đặt Dependencies

```bash
cd order-service
npm install nodemailer
```

### Bước 2: Cấu hình Email

Tạo file `.env` trong thư mục `order-service/` dựa trên `.env.example`:

```bash
# Copy file example
cp .env.example .env
```

Chỉnh sửa file `.env` và thêm thông tin email của bạn:

```
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_FROM=noreply@ecommerce.com
```

### Bước 3: Lấy App Password (Nếu dùng Gmail)

1. Đăng nhập vào [Google Account](https://myaccount.google.com/)
2. Chọn "Security" (Bảo mật) từ menu bên trái
3. Tìm "App passwords" (Có thể cần bật "Less secure app access" trước)
4. Chọn Mail và Windows Computer (hoặc thiết bị của bạn)
5. Google sẽ tạo ra một mật khẩu 16 ký tự
6. Sao chép mật khẩu này và dán vào `EMAIL_PASSWORD` trong file `.env`

---

## 📡 API ENDPOINTS

### 1. Gửi Email Hóa Đơn

**Endpoint:** `POST /orders/:id/send-invoice`

**Mô tả:** Gửi email hóa đơn chi tiết đến khách hàng

**Request Body:**
```json
{
  "email": "customer@example.com",
  "customerName": "Nguyễn Văn A"
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Email hóa đơn đã gửi thành công",
  "data": {
    "success": true,
    "message": "Email hóa đơn đã gửi thành công",
    "messageId": "<message-id@example.com>"
  }
}
```

**Response (Error):**
```json
{
  "success": false,
  "message": "Lỗi khi gửi email hóa đơn",
  "error": "Error message"
}
```

### 2. Gửi Email Xác Nhận Đơn Hàng

**Endpoint:** `POST /orders/:id/send-confirmation`

**Mô tả:** Gửi email xác nhận đơn hàng đã nhận

**Request Body:**
```json
{
  "email": "customer@example.com",
  "customerName": "Nguyễn Văn A"
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Email xác nhận đơn hàng đã gửi thành công",
  "data": {
    "success": true,
    "message": "Email xác nhận đơn hàng đã gửi thành công",
    "messageId": "<message-id@example.com>"
  }
}
```

### 3. Gửi Email Tự Động

**Endpoint:** `POST /orders/:id/send-email-auto`

**Mô tả:** Gửi email hóa đơn tự động (có thể được gọi từ API Gateway hoặc service khác)

**Request Body:**
```json
{
  "email": "customer@example.com",
  "customerName": "Nguyễn Văn A"
}
```

---

## 🔄 CÁC FILE ĐƯỢC TẠO/CHỈNH SỬA

### File Tạo Mới:

1. **`order-service/config/email.js`**
   - Cấu hình Nodemailer transporter
   - Kết nối đến SMTP server

2. **`order-service/functions/emailService.js`**
   - `sendInvoiceEmail()` - Gửi email hóa đơn
   - `sendOrderConfirmationEmail()` - Gửi email xác nhận

3. **`order-service/functions/emailTemplates.js`**
   - Template HTML cho email hóa đơn

4. **`order-service/.env.example`**
   - File ví dụ cấu hình email

### File Chỉnh Sửa:

1. **`order-service/controllers/orderController.js`**
   - Thêm 3 hàm: `sendInvoice()`, `sendConfirmation()`, `sendInvoiceAuto()`

2. **`order-service/routes/orderRoutes.js`**
   - Thêm 3 route mới cho gửi email

3. **`order-service/package.json`**
   - Thêm dependency `nodemailer`

---

## 💻 CÁC TRƯỜNG HỢP SỬ DỤNG

### Kịch Bản 1: Gửi Email Sau Khi Tạo Đơn Hàng

```javascript
// Trong createOrder controller hoặc service
const order = await OrderModel.createOrder(req.body);

// Gửi email xác nhận
const confirmationResult = await sendOrderConfirmationEmail({
  email: userEmail,
  customerName: userName,
  order: order,
  orderItems: order.items
});

// Gửi email hóa đơn
const invoiceResult = await sendInvoiceEmail({
  email: userEmail,
  customerName: userName,
  order: order,
  orderItems: order.items,
  shippingAddress: order.shipping_address
});
```

### Kịch Bản 2: Gửi Lại Email Hóa Đơn

Khách hàng yêu cầu gửi lại hóa đơn:

```bash
curl -X POST http://localhost:3003/orders/1/send-invoice \
  -H "Content-Type: application/json" \
  -d '{
    "email": "customer@example.com",
    "customerName": "Nguyễn Văn A"
  }'
```

### Kịch Bản 3: Tích Hợp Với API Gateway

Từ API Gateway, gọi order-service để gửi email:

```javascript
const response = await fetch('http://order-service:3003/orders/1/send-invoice', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: customer.email,
    customerName: customer.full_name
  })
});
```

---

## 🧪 TESTING TRƯỚC SỬ DỤNG PRODUCTION

Khuyến nghị dùng **Mailtrap** để test email mà không cần gửi thật:

1. Đăng ký tài khoản tại [Mailtrap.io](https://mailtrap.io)
2. Nhận SMTP credentials
3. Cập nhật file `.env`:
   ```
   EMAIL_HOST=smtp.mailtrap.io
   EMAIL_PORT=2525
   EMAIL_SECURE=false
   EMAIL_USER=<mailtrap-user>
   EMAIL_PASSWORD=<mailtrap-password>
   ```
4. Test gửi email mà không sợ gửi nhầm

---

## ⚠️ TROUBLESHOOTING

### Lỗi: "EAUTH: Invalid credentials"

- Kiểm tra email và mật khẩu trong `.env`
- Nếu dùng Gmail, đảm bảo đã tạo App Password
- Không dùng password Gmail thường, phải dùng App Password

### Lỗi: "Connection timeout"

- Kiểm tra SMTP host và port có đúng không
- Kiểm tra connection mạng
- Một số ISP có thể block port 587, thử port 465 (với SECURE=true)

### Email không đến hộp thư

- Kiểm tra hộp thư Spam
- Đảm bảo email address đúng trong request
- Kiểm tra logs xem có lỗi gì không

### Logs Email Service

Kiểm tra console logs để debug:
```
✅ Email service is ready to send messages
✅ Email hóa đơn đã gửi thành công đến customer@example.com
```

---

## 📝 CHƯƠNG TRÌNH SỰ KIỆN TƯƠNG LAI

Để tự động gửi email khi đơn hàng đạt trạng thái nhất định:

1. **Thêm webhook** khi order status thay đổi
2. **Queue system** (Bull, RabbitMQ) để gửi email async
3. **Email template versioning** cho các loại email khác nhau
4. **Tracking emails** - biết khi nào khách hàng mở email
5. **Batch sending** cho promotional emails

---

## 📧 LIÊN HỆ HỖ TRỢ

Nếu có vấn đề, vui lòng kiểm tra:
1. File `.env` có cấu hình đúng không
2. SMTP credentials có hợp lệ không
3. Network connection đến SMTP server
4. Check logs trong console

**Mã lỗi phổ biến:**
- `Error: Invalid login` - Email/password sai
- `Error: self signed certificate` - SSL issue
- `Error: Invalid recipient` - Email format không đúng
