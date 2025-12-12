const CouponModel = require('../models/couponModel');
const CouponUsageModel = require('../models/couponUsageModel');

exports.listUsage = async (req, res) => {
  try {
    const usage = await CouponUsageModel.listUsage(req.query);
    res.json({ success: true, data: usage, total: usage.length });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy lịch sử sử dụng mã',
      error: error.message
    });
  }
};

exports.recordUsage = async (req, res) => {
  const required = ['coupon_id', 'user_id'];
  const missing = required.filter((field) => !req.body[field] && req.body[field] !== 0);

  if (missing.length) {
    return res.status(400).json({
      success: false,
      message: `Thiếu các trường: ${missing.join(', ')}`
    });
  }

  try {
    const coupon = await CouponModel.findById(req.body.coupon_id);
    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy mã giảm giá' });
    }

    const usage = await CouponUsageModel.recordUsage({
      coupon_id: req.body.coupon_id,
      user_id: req.body.user_id,
      order_id: req.body.order_id,
      discount_amount: req.body.discount_amount
    });
    await CouponModel.incrementUsage(req.body.coupon_id);

    res.status(201).json({
      success: true,
      message: 'Ghi nhận sử dụng mã thành công',
      data: usage
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể ghi nhận sử dụng mã',
      error: error.message
    });
  }
};


