const PaymentModel = require('../models/paymentModel');

exports.healthCheck = (_req, res) => {
  res.json({
    status: 'UP',
    service: 'payment-service',
    timestamp: new Date().toISOString()
  });
};

exports.listPayments = async (req, res) => {
  try {
    const data = await PaymentModel.listPayments(req.query);
    res.json({ success: true, data, total: data.length });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy danh sách thanh toán',
      error: error.message
    });
  }
};

exports.getPaymentById = async (req, res) => {
  try {
    const payment = await PaymentModel.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy thanh toán' });
    }
    res.json({ success: true, data: payment });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy thanh toán',
      error: error.message
    });
  }
};

exports.createPayment = async (req, res) => {
  const required = ['order_id', 'user_id', 'amount', 'payment_method'];
  const missing = required.filter((field) => !req.body[field] && req.body[field] !== 0);

  if (missing.length) {
    return res.status(400).json({
      success: false,
      message: `Thiếu các trường: ${missing.join(', ')}`
    });
  }

  try {
    const payment = await PaymentModel.createPayment(req.body);
    res.status(201).json({
      success: true,
      message: 'Khởi tạo thanh toán thành công',
      data: payment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể tạo thanh toán',
      error: error.message
    });
  }
};

exports.updatePaymentStatus = async (req, res) => {
  if (!req.body.status) {
    return res.status(400).json({ success: false, message: 'Thiếu trạng thái mới' });
  }

  try {
    const payment = await PaymentModel.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy thanh toán' });
    }

    const updated = await PaymentModel.updatePaymentStatus(
      req.params.id,
      req.body.status,
      req.body.gateway_response
    );
    res.json({
      success: true,
      message: 'Cập nhật trạng thái thành công',
      data: updated
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể cập nhật thanh toán',
      error: error.message
    });
  }
};

exports.deletePayment = async (req, res) => {
  try {
    const deleted = await PaymentModel.deletePayment(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy thanh toán' });
    }
    res.json({ success: true, message: 'Xóa thanh toán thành công' });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể xóa thanh toán',
      error: error.message
    });
  }
};


