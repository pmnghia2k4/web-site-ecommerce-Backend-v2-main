/**
 * HƯỚNG DẪN TÍCH HỢP HOÀN CHỈNH
 * 
 * Đây là ví dụ cách tích hợp gửi email vào trong createOrder flow
 * Bạn có thể copy code này và thêm vào orderController.js hoặc order model
 */

// ============================================
// CÁCH 1: Gửi email tự động khi tạo đơn hàng
// ============================================

const OrderModel = require('./models/orderModel');
const { sendInvoiceEmail, sendOrderConfirmationEmail } = require('./functions/emailService');
const { getUserInfo } = require('./functions/userService');

/**
 * Tạo đơn hàng và gửi email tự động
 * 
 * @example
 * POST /orders
 * {
 *   "user_id": 1,
 *   "items": [...],
 *   "shipping_address": {...},
 *   "sendEmail": true // Flag để gửi email
 * }
 */
exports.createOrderWithEmail = async (req, res) => {
  try {
    // Validate
    if (!req.body.user_id) {
      return res.status(400).json({ success: false, message: 'Thiếu user_id' });
    }
    if (!Array.isArray(req.body.items) || req.body.items.length === 0) {
      return res.status(400).json({ success: false, message: 'Cần cung cấp danh sách sản phẩm' });
    }
    if (!req.body.shipping_address) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin giao hàng' });
    }

    // 1. Tạo đơn hàng
    const order = await OrderModel.createOrder(req.body);

    // 2. Nếu flag sendEmail = true, lấy thông tin khách hàng và gửi email
    if (req.body.sendEmail === true) {
      try {
        // Lấy thông tin khách hàng từ user-service
        const userInfo = await getUserInfo(req.body.user_id);

        // Gửi email xác nhận
        await sendOrderConfirmationEmail({
          email: userInfo.email,
          customerName: userInfo.fullName,
          order: order,
          orderItems: order.items
        });

        // Gửi email hóa đơn chi tiết
        await sendInvoiceEmail({
          email: userInfo.email,
          customerName: userInfo.fullName,
          order: order,
          orderItems: order.items,
          shippingAddress: order.shipping_address
        });

        console.log(`✅ Emails sent to ${userInfo.email}`);
      } catch (emailError) {
        console.error('⚠️ Failed to send email but order was created:', emailError.message);
        // Email fail không block order creation
      }
    }

    res.status(201).json({
      success: true,
      message: 'Tạo đơn hàng thành công',
      data: order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể tạo đơn hàng',
      error: error.message
    });
  }
};

// ============================================
// CÁCH 2: Queue/Async Job (Khuyến nghị cho production)
// ============================================

/**
 * Ví dụ dùng Bull queue (npm install bull)
 * Tách riêng việc gửi email để không block request
 */
const Queue = require('bull');
const emailQueue = new Queue('email', process.env.REDIS_URL);

// Worker xử lý email từ queue
emailQueue.process(async (job) => {
  const { userId, orderId } = job.data;

  try {
    const order = await OrderModel.getOrderById(orderId);
    const userInfo = await getUserInfo(userId);

    await sendInvoiceEmail({
      email: userInfo.email,
      customerName: userInfo.fullName,
      order: order,
      orderItems: order.items,
      shippingAddress: order.shipping_address
    });

    console.log(`✅ Email sent for order ${orderId}`);
  } catch (error) {
    console.error(`❌ Failed to send email for order ${orderId}:`, error.message);
    throw error; // Retry
  }
});

/**
 * Tạo đơn hàng với queue email
 */
exports.createOrderWithQueue = async (req, res) => {
  try {
    // Validate input
    if (!req.body.user_id || !Array.isArray(req.body.items) || !req.body.shipping_address) {
      return res.status(400).json({ success: false, message: 'Invalid input' });
    }

    // Tạo đơn hàng
    const order = await OrderModel.createOrder(req.body);

    // Queue email job (async)
    await emailQueue.add(
      {
        userId: req.body.user_id,
        orderId: order.id
      },
      {
        attempts: 3, // Retry 3 times
        backoff: {
          type: 'exponential',
          delay: 2000
        }
      }
    );

    res.status(201).json({
      success: true,
      message: 'Tạo đơn hàng thành công. Email sẽ được gửi ngay',
      data: order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể tạo đơn hàng',
      error: error.message
    });
  }
};

// ============================================
// CÁCH 3: Webhook Event (Khuyến nghị nhất)
// ============================================

/**
 * Emit event khi đơn hàng được tạo
 * Các service khác lắng nghe event này để gửi email
 */
const EventEmitter = require('events');
const orderEvents = new EventEmitter();

/**
 * Order created event
 */
orderEvents.on('order.created', async (orderData) => {
  const { orderId, userId } = orderData;

  try {
    const order = await OrderModel.getOrderById(orderId);
    const userInfo = await getUserInfo(userId);

    // Gửi email xác nhận
    await sendOrderConfirmationEmail({
      email: userInfo.email,
      customerName: userInfo.fullName,
      order: order,
      orderItems: order.items
    });

    // Gửi email hóa đơn
    await sendInvoiceEmail({
      email: userInfo.email,
      customerName: userInfo.fullName,
      order: order,
      orderItems: order.items,
      shippingAddress: order.shipping_address
    });

    console.log(`✅ Emails sent for order ${orderId}`);
  } catch (error) {
    console.error(`❌ Email error for order ${orderId}:`, error.message);
  }
});

/**
 * Tạo đơn hàng và emit event
 */
exports.createOrderWithEvent = async (req, res) => {
  try {
    // Validate
    if (!req.body.user_id || !Array.isArray(req.body.items) || !req.body.shipping_address) {
      return res.status(400).json({ success: false, message: 'Invalid input' });
    }

    // Tạo đơn hàng
    const order = await OrderModel.createOrder(req.body);

    // Emit event (non-blocking)
    setImmediate(() => {
      orderEvents.emit('order.created', {
        orderId: order.id,
        userId: req.body.user_id
      });
    });

    res.status(201).json({
      success: true,
      message: 'Tạo đơn hàng thành công',
      data: order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể tạo đơn hàng',
      error: error.message
    });
  }
};

// ============================================
// CÁCH 4: Gửi Email Thủ Công (Admin)
// ============================================

/**
 * Admin có thể gửi lại email cho khách hàng
 * 
 * @example
 * POST /admin/orders/123/resend-invoice
 * {
 *   "sendTo": "customer@example.com"
 * }
 */
exports.resendInvoiceEmail = async (req, res) => {
  try {
    const orderId = req.params.id;
    const { sendTo, customerName } = req.body;

    if (!sendTo) {
      return res.status(400).json({
        success: false,
        message: 'Email address required'
      });
    }

    const order = await OrderModel.getOrderById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const result = await sendInvoiceEmail({
      email: sendTo,
      customerName: customerName || 'Khách Hàng',
      order: order,
      orderItems: order.items,
      shippingAddress: order.shipping_address
    });

    res.json({
      success: result.success,
      message: result.message
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to send email',
      error: error.message
    });
  }
};

// ============================================
// EXPORTS
// ============================================

module.exports = {
  createOrderWithEmail,
  createOrderWithQueue,
  createOrderWithEvent,
  resendInvoiceEmail,
  emailQueue,
  orderEvents
};
