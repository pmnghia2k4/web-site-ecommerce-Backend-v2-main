const OrderModel = require('../models/orderModel');
const { sendInvoiceEmail, sendOrderConfirmationEmail } = require('../functions/emailService');
const db = require('../models/db');

exports.healthCheck = (_req, res) => {
  res.json({
    status: 'UP',
    service: 'order-service',
    timestamp: new Date().toISOString()
  });
};

exports.listOrders = async (req, res) => {
  try {
    const result = await OrderModel.listOrders(req.query);
    res.json({
      success: true,
      data: result.data,
      pagination: result.pagination
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy danh sách đơn hàng',
      error: error.message
    });
  }
};

exports.getOrderById = async (req, res) => {
  try {
    const order = await OrderModel.getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
    }
    res.json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy đơn hàng',
      error: error.message
    });
  }
};

exports.createOrder = async (req, res) => {
  if (!req.body.user_id) {
    return res.status(400).json({ success: false, message: 'Thiếu user_id' });
  }
  if (!Array.isArray(req.body.items) || req.body.items.length === 0) {
    return res.status(400).json({ success: false, message: 'Cần cung cấp danh sách sản phẩm' });
  }
  if (!req.body.shipping_address) {
    return res.status(400).json({ success: false, message: 'Thiếu thông tin giao hàng' });
  }

  try {
    const order = await OrderModel.createOrder(req.body);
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

exports.updateOrderStatus = async (req, res) => {
  if (
    typeof req.body.status === 'undefined' &&
    typeof req.body.payment_status === 'undefined' &&
    typeof req.body.shipping_status === 'undefined'
  ) {
    return res.status(400).json({
      success: false,
      message: 'Cần cung cấp ít nhất một trường trạng thái'
    });
  }

  try {
    const orderId = req.params.id;
    const order = await OrderModel.updateOrderStatus(orderId, req.body);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
    }

    // Nếu payment_status thay đổi thành 'paid', tự động gửi email hóa đơn
    if (req.body.payment_status === 'paid') {
      // Lấy thông tin khách hàng từ request body
      const customerEmail = req.body.email;
      const customerName = req.body.customerName;

      // Nếu có email trong request, gửi email hóa đơn
      if (customerEmail && customerName) {
        try {
          const emailResult = await sendInvoiceEmail({
            email: customerEmail,
            customerName: customerName,
            order: order,
            orderItems: order.items,
            shippingAddress: order.shipping_address
          });

          console.log(`✅ Email hóa đơn đã gửi tự động cho đơn hàng ${orderId}:`, emailResult.message);
        } catch (emailError) {
          console.error(`⚠️ Lỗi khi gửi email hóa đơn cho đơn hàng ${orderId}:`, emailError.message);
          // Không return error ở đây, để process vẫn thành công
        }
      } else {
        console.log(`⚠️ Thiếu email hoặc customerName để gửi email hóa đơn cho đơn hàng ${orderId}`);
      }
    }

    res.json({
      success: true,
      message: 'Cập nhật trạng thái đơn hàng thành công',
      data: order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể cập nhật trạng thái đơn hàng',
      error: error.message
    });
  }
};

exports.deleteOrder = async (req, res) => {
  try {
    const deleted = await OrderModel.deleteOrder(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
    }
    res.json({ success: true, message: 'Xóa đơn hàng thành công' });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể xóa đơn hàng',
      error: error.message
    });
  }
};

/**
 * Gửi email hóa đơn cho khách hàng
 * POST /orders/:id/send-invoice
 */
exports.sendInvoice = async (req, res) => {
  try {
    const orderId = req.params.id;

    // Lấy thông tin đơn hàng
    const order = await OrderModel.getOrderById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng'
      });
    }

    // Lấy thông tin khách hàng từ user-service (từ request hoặc database)
    const customerEmail = req.body.email;
    const customerName = req.body.customerName;

    if (!customerEmail || !customerName) {
      return res.status(400).json({
        success: false,
        message: 'Cần cung cấp email và tên khách hàng'
      });
    }

    // Gửi email hóa đơn
    const emailResult = await sendInvoiceEmail({
      email: customerEmail,
      customerName: customerName,
      order: order,
      orderItems: order.items,
      shippingAddress: order.shipping_address
    });

    if (emailResult.success) {
      res.json({
        success: true,
        message: 'Email hóa đơn đã gửi thành công',
        data: emailResult
      });
    } else {
      res.status(500).json({
        success: false,
        message: emailResult.message,
        error: emailResult.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Lỗi khi gửi email hóa đơn',
      error: error.message
    });
  }
};

/**
 * Gửi email xác nhận đơn hàng cho khách hàng
 * POST /orders/:id/send-confirmation
 */
exports.sendConfirmation = async (req, res) => {
  try {
    const orderId = req.params.id;

    // Lấy thông tin đơn hàng
    const order = await OrderModel.getOrderById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng'
      });
    }

    // Lấy thông tin khách hàng
    const customerEmail = req.body.email;
    const customerName = req.body.customerName;

    if (!customerEmail || !customerName) {
      return res.status(400).json({
        success: false,
        message: 'Cần cung cấp email và tên khách hàng'
      });
    }

    // Gửi email xác nhận
    const emailResult = await sendOrderConfirmationEmail({
      email: customerEmail,
      customerName: customerName,
      order: order,
      orderItems: order.items
    });

    if (emailResult.success) {
      res.json({
        success: true,
        message: 'Email xác nhận đơn hàng đã gửi thành công',
        data: emailResult
      });
    } else {
      res.status(500).json({
        success: false,
        message: emailResult.message,
        error: emailResult.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Lỗi khi gửi email xác nhận',
      error: error.message
    });
  }
};

/**
 * Tự động gửi email hóa đơn sau khi tạo đơn hàng
 * POST /orders/:id/send-email-auto
 * Endpoint này được gọi tự động từ createOrder hoặc gọi từ API Gateway
 */
exports.sendInvoiceAuto = async (req, res) => {
  try {
    const orderId = req.params.id;

    // Lấy đơn hàng
    const order = await OrderModel.getOrderById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng'
      });
    }

    // Nếu không có email trong body, lấy từ user-service thông qua user_id
    let customerEmail = req.body.email;
    let customerName = req.body.customerName;

    // Nếu không có trong request, bạn có thể lấy từ external API
    // Ví dụ: gọi user-service để lấy email
    if (!customerEmail || !customerName) {
      // Placeholder - bạn cần implement để lấy từ user-service
      return res.status(400).json({
        success: false,
        message: 'Cần cung cấp email và tên khách hàng'
      });
    }

    // Gửi email
    const emailResult = await sendInvoiceEmail({
      email: customerEmail,
      customerName: customerName,
      order: order,
      orderItems: order.items,
      shippingAddress: order.shipping_address
    });

    res.json({
      success: emailResult.success,
      message: emailResult.message,
      data: emailResult
    });
  } catch (error) {
    console.error('Error in sendInvoiceAuto:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi gửi email tự động',
      error: error.message
    });
  }
};
/**
 * Xác nhận thanh toán và gửi email hóa đơn
 * POST /orders/:id/confirm-payment
 * Endpoint này được gọi từ payment-service sau khi thanh toán thành công
 */
exports.confirmPaymentAndSendInvoice = async (req, res) => {
  try {
    const orderId = req.params.id;
    const { email, customerName } = req.body;

    // Validate
    if (!email || !customerName) {
      return res.status(400).json({
        success: false,
        message: 'Cần cung cấp email và customerName'
      });
    }

    // Lấy đơn hàng
    const order = await OrderModel.getOrderById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng'
      });
    }

    // Cập nhật payment_status thành 'paid'
    const updatedOrder = await OrderModel.updateOrderStatus(orderId, {
      payment_status: 'paid'
    });

    // Gửi email hóa đơn
    const emailResult = await sendInvoiceEmail({
      email: email,
      customerName: customerName,
      order: updatedOrder,
      orderItems: updatedOrder.items,
      shippingAddress: updatedOrder.shipping_address
    });

    if (emailResult.success) {
      res.json({
        success: true,
        message: 'Thanh toán đã được xác nhận. Email hóa đơn đã gửi',
        data: {
          order: updatedOrder,
          email: emailResult
        }
      });
    } else {
      // Order được update, nhưng email gửi lỗi
      res.status(206).json({
        success: true,
        message: 'Thanh toán đã được xác nhận nhưng gửi email thất bại',
        data: {
          order: updatedOrder,
          emailError: emailResult.message
        }
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Lỗi khi xác nhận thanh toán',
      error: error.message
    });
  }
};