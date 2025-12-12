## 📧 TÓMIỂU CHỨC NĂNG GỬI EMAIL

### ✅ ĐÃ HOÀN THÀNH

Hệ thống đã được setup để **gửi email tự động** đến khách hàng khi có đơn hàng mới.

---

## 📂 CÁC FILE ĐÃ TẠO

### 1. **Cấu Hình Email**
- `order-service/config/email.js` - Nodemailer setup
- `order-service/.env.example` - Template biến môi trường

### 2. **Email Service & Template**
- `order-service/functions/emailService.js` - Logic gửi email
  - `sendInvoiceEmail()` - Gửi hóa đơn chi tiết
  - `sendOrderConfirmationEmail()` - Gửi xác nhận đơn hàng
- `order-service/functions/emailTemplates.js` - HTML templates
- `order-service/functions/userService.js` - Lấy data từ user-service

### 3. **API Endpoints**
- `order-service/controllers/orderController.js` - 3 controller mới
  - `sendInvoice()` - POST /orders/:id/send-invoice
  - `sendConfirmation()` - POST /orders/:id/send-confirmation
  - `sendInvoiceAuto()` - POST /orders/:id/send-email-auto
- `order-service/routes/orderRoutes.js` - 3 route mới

### 4. **Hướng Dẫn**
- `HUONG_DAN_SEND_EMAIL.md` - Hướng dẫn chi tiết
- `order-service/HUONG_DAN_TICH_HOP_EMAIL.js` - Ví dụ code tích hợp

---

## 🚀 QUICK START

### 1. Cài Đặt
```bash
cd order-service
npm install nodemailer
```

### 2. Cấu Hình .env
```bash
cp .env.example .env
# Chỉnh sửa .env và thêm email credentials
```

### 3. Gửi Email
```bash
# Gửi email hóa đơn
curl -X POST http://localhost:3003/orders/1/send-invoice \
  -H "Content-Type: application/json" \
  -d '{
    "email": "customer@example.com",
    "customerName": "Nguyễn Văn A"
  }'
```

---

## 📧 LOẠI EMAIL

### Email #1: Xác Nhận Đơn Hàng
- Gửi ngay khi đơn hàng được tạo
- Thông báo: "Đơn hàng đã được xác nhận"
- Chứa: Mã đơn hàng, ngày đặt, tổng tiền

### Email #2: Hóa Đơn Chi Tiết
- Chứa toàn bộ chi tiết đơn hàng
- Danh sách sản phẩm, giá, số lượng
- Địa chỉ giao hàng
- Tóm tắt thanh toán (tổng, giảm giá, phí ship, tổng cộng)

---

## 🔧 BIẾN MÔI TRƯỜNG CẦN THIẾT

```
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_FROM=noreply@ecommerce.com
```

### Hỗ Trợ Các SMTP Provider:
- ✅ Gmail (khuyến nghị)
- ✅ Mailtrap (testing)
- ✅ SendGrid
- ✅ AWS SES
- ✅ Office 365
- ✅ Any SMTP server

---

## 💡 CÁC CÁCH TÍCH HỢP

### Cách 1: Gửi Trực Tiếp (Synchronous)
```javascript
await sendInvoiceEmail({
  email: userEmail,
  customerName: userName,
  order: order,
  orderItems: order.items,
  shippingAddress: order.shipping_address
});
```

### Cách 2: Queue Job (Async - Khuyến nghị)
```javascript
// Sử dụng Bull, BullMQ hoặc Agenda
emailQueue.add({ userId, orderId });
```

### Cách 3: Event System (Best Practice)
```javascript
orderEvents.emit('order.created', { orderId, userId });
```

### Cách 4: API Call (Manual)
```bash
POST /orders/:id/send-invoice
POST /orders/:id/send-confirmation
```

---

## 🧪 TEST EMAIL (Recommended)

Dùng **Mailtrap.io** để test email mà không cần gửi thật:

1. Đăng ký [mailtrap.io](https://mailtrap.io)
2. Lấy SMTP credentials
3. Update .env:
   ```
   EMAIL_HOST=smtp.mailtrap.io
   EMAIL_PORT=2525
   EMAIL_USER=<mailtrap-user>
   EMAIL_PASSWORD=<mailtrap-pass>
   ```

---

## 📋 CHECKLIST SETUP

- [ ] Cài đặt nodemailer: `npm install nodemailer`
- [ ] Copy `.env.example` to `.env`
- [ ] Điền email credentials trong `.env`
- [ ] Test kết nối email (check logs "✅ Email service is ready")
- [ ] Test gửi email qua API endpoint
- [ ] Tích hợp vào create order flow
- [ ] Setup queue/event system (optional nhưng khuyến nghị)

---

## 🎯 NEXT STEPS (Optional)

1. **Email Analytics**
   - Theo dõi khi nào email được mở
   - Tracking click links

2. **Email Scheduling**
   - Gửi email theo schedule (ví dụ: gửi nhắc nhở sau 3 ngày)

3. **Notification Preferences**
   - Cho phép khách hàng chọn loại email nhận

4. **Template Management**
   - Dashboard để tạo/chỉnh sửa email templates

5. **Batch Email**
   - Gửi promotional emails cho nhiều khách hàng

6. **Email Attachment**
   - Đính kèm PDF hóa đơn

---

## 📞 SUPPORT

Xem chi tiết: `HUONG_DAN_SEND_EMAIL.md`

Ví dụ code tích hợp: `order-service/HUONG_DAN_TICH_HOP_EMAIL.js`
