const RefundModel = require('../models/refundModel');
const PaymentModel = require('../models/paymentModel');

exports.listRefunds = async (req, res) => {
  try {
    const refunds = await RefundModel.listRefunds(req.query);
    res.json({ success: true, data: refunds, total: refunds.length });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy danh sách hoàn tiền',
      error: error.message
    });
  }
};

exports.getRefundById = async (req, res) => {
  try {
    const refund = await RefundModel.findById(req.params.id);
    if (!refund) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu hoàn tiền' });
    }
    res.json({ success: true, data: refund });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy hoàn tiền',
      error: error.message
    });
  }
};

exports.createRefund = async (req, res) => {
  const required = ['payment_id', 'order_id', 'refund_amount'];
  const missing = required.filter((field) => !req.body[field] && req.body[field] !== 0);

  if (missing.length) {
    return res.status(400).json({
      success: false,
      message: `Thiếu các trường: ${missing.join(', ')}`
    });
  }

  try {
    const payment = await PaymentModel.findById(req.body.payment_id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy giao dịch thanh toán' });
    }

    const refund = await RefundModel.createRefund(req.body);
    res.status(201).json({
      success: true,
      message: 'Tạo yêu cầu hoàn tiền thành công',
      data: refund
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể tạo yêu cầu hoàn tiền',
      error: error.message
    });
  }
};

exports.updateRefund = async (req, res) => {
  try {
    const refund = await RefundModel.updateRefund(req.params.id, req.body);
    if (!refund) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu hoàn tiền' });
    }
    res.json({
      success: true,
      message: 'Cập nhật hoàn tiền thành công',
      data: refund
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể cập nhật hoàn tiền',
      error: error.message
    });
  }
};

exports.deleteRefund = async (req, res) => {
  try {
    const deleted = await RefundModel.deleteRefund(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu hoàn tiền' });
    }
    res.json({ success: true, message: 'Xóa yêu cầu hoàn tiền thành công' });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể xóa hoàn tiền',
      error: error.message
    });
  }
};


