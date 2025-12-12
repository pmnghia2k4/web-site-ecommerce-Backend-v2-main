# GỬI EMAIL HÓA ĐƠN SAU KHI THANH TOÁN

## 📧 Tính Năng

Hệ thống sẽ **tự động gửi email hóa đơn** cho khách hàng ngay khi thanh toán được xác nhận.

---

## 🚀 CÁCH HOẠT ĐỘNG

### Cách 1: Qua Endpoint Chuyên Biệt (✨ KHUYẾN NGHỊ)

Khi payment-service xác nhận thanh toán thành công, gọi endpoint này:

**POST** `/orders/:id/confirm-payment`

```json
{
  "email": "customer@gmail.com",
  "customerName": "Nguyễn Văn A"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Thanh toán đã được xác nhận. Email hóa đơn đã gửi",
  "data": {
    "order": {...},
    "email": {
      "success": true,
      "message": "Email hóa đơn đã gửi thành công",
      "messageId": "..."
    }
  }
}
```

**Điều gì xảy ra:**
1. ✅ Cập nhật `payment_status = 'paid'`
2. ✅ Tự động gửi email hóa đơn
3. ✅ Return toàn bộ thông tin

---

### Cách 2: Qua Endpoint Update Status

Cũng có thể gửi email hóa đơn khi cập nhật trạng thái:

**PUT** `/orders/:id/status`

```json
{
  "payment_status": "paid",
  "email": "customer@gmail.com",
  "customerName": "Nguyễn Văn A"
}
```

**Khi nào email được gửi:**
- ✅ `payment_status` = `'paid'`
- ✅ Có `email` trong request body
- ✅ Có `customerName` trong request body

**Nếu thiếu email/customerName:**
- ✅ Update status vẫn thành công
- ⚠️ Email không được gửi (log warning)

---

## 📋 INTERGRATION WITH PAYMENT SERVICE

Khi payment xử lý xong, gọi order-service:

```javascript
// payment-service/controllers/paymentController.js
const response = await fetch('http://order-service:3003/orders/123/confirm-payment', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'customer@gmail.com',
    customerName: 'Nguyễn Văn A'
  })
});
```

---

## 📧 EMAIL ĐƯỢC GỬI

Loại email: **Hóa Đơn Chi Tiết** (Invoice)

**Nội dung:**
- ✅ Mã đơn hàng
- ✅ Ngày đặt hàng
- ✅ Danh sách sản phẩm (tên, số lượng, giá)
- ✅ Địa chỉ giao hàng
- ✅ Tóm tắt thanh toán (tổng tiền, giảm giá, phí ship, tổng cộng)
- ✅ Trạng thái đơn hàng và thanh toán

---

## 🔄 QUY TRÌNH CHI TIẾT

```
1. Khách hàng đặt hàng
   ↓
2. Order service tạo đơn (payment_status = 'unpaid')
   ↓
3. Khách hàng thanh toán (payment-service)
   ↓
4. Payment service gọi: POST /orders/:id/confirm-payment
   ↓
5. Order service:
   - Cập nhật payment_status = 'paid'
   - Gửi email hóa đơn tự động
   ↓
6. Khách hàng nhận email hóa đơn ✅
```

---

## ⚙️ CẤU HÌNH YÊCẦU

File `.env` trong `order-service/`:

```
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_FROM=noreply@ecommerce.com
```

---

## 🧪 TEST

### Sử dụng Postman:

```
POST http://localhost:3003/orders/1/confirm-payment
Content-Type: application/json

{
  "email": "test@gmail.com",
  "customerName": "Test Customer"
}
```

---

## 📝 LỰA CHỌN

### ✅ Gửi Email Sau Thanh Toán (Default - Hiện Tại)

- Email chỉ gửi khi `payment_status = 'paid'`
- Tránh gửi email hóa đơn khi chưa thanh toán

### 🔄 Gửi Email Ngay Khi Tạo Đơn Hàng

Nếu muốn quay lại, uncomment code trong `createOrder`:

```javascript
// Gửi email xác nhận khi tạo order
await sendOrderConfirmationEmail({...});
```

---

## ✅ ENDPOINTS CÓ SẴN

| Method | URL | Mô Tả |
|--------|-----|-------|
| **POST** | `/orders/:id/confirm-payment` | ⭐ Xác nhận thanh toán + gửi email hóa đơn |
| **PUT** | `/orders/:id/status` | Cập nhật status (có thể gửi email) |
| **POST** | `/orders/:id/send-invoice` | Gửi email hóa đơn manual |
| **POST** | `/orders/:id/send-confirmation` | Gửi email xác nhận đơn hàng |

---

## 🎯 YÊU CẦU TIẾP THEO

Nếu bạn muốn thêm:

1. **Gửi email tự động khi order status thay đổi**
   - Ví dụ: Gửi email khi `status = 'shipped'`

2. **Gửi email nhắc nhở thanh toán**
   - Ví dụ: Gửi nhắc nhở sau 2 ngày nếu chưa thanh toán

3. **Gửi email khi order bị hủy**
   - Ví dụ: Gửi thông báo hủy đơn khi `status = 'cancelled'`

4. **Attachment PDF hóa đơn**
   - Đính kèm file PDF hóa đơn trong email

Hãy cho tôi biết! 🚀
