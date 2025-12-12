const CouponModel = require('../models/couponModel');

exports.listCoupons = async (req, res) => {
  try {
    const coupons = await CouponModel.listCoupons(req.query);
    res.json({ success: true, data: coupons, total: coupons.length });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy danh sách mã giảm giá',
      error: error.message
    });
  }
};

exports.getCouponById = async (req, res) => {
  try {
    const coupon = await CouponModel.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy mã giảm giá' });
    }
    res.json({ success: true, data: coupon });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy mã giảm giá',
      error: error.message
    });
  }
};

exports.getCouponByCode = async (req, res) => {
  try {
    const coupon = await CouponModel.findByCode(req.params.code);
    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy mã giảm giá' });
    }
    res.json({ success: true, data: coupon });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy mã giảm giá',
      error: error.message
    });
  }
};

exports.createCoupon = async (req, res) => {
  const required = ['discount_type', 'discount_value'];
  const missing = required.filter((field) => !req.body[field] && req.body[field] !== 0);

  if (missing.length) {
    return res.status(400).json({
      success: false,
      message: `Thiếu các trường: ${missing.join(', ')}`
    });
  }

  try {
    const coupon = await CouponModel.createCoupon(req.body);
    res.status(201).json({
      success: true,
      message: 'Tạo mã giảm giá thành công',
      data: coupon
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể tạo mã giảm giá',
      error: error.message
    });
  }
};

exports.updateCoupon = async (req, res) => {
  try {
    const updated = await CouponModel.updateCoupon(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy mã giảm giá' });
    }
    res.json({
      success: true,
      message: 'Cập nhật mã giảm giá thành công',
      data: updated
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể cập nhật mã giảm giá',
      error: error.message
    });
  }
};

exports.deleteCoupon = async (req, res) => {
  try {
    const deleted = await CouponModel.deleteCoupon(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy mã giảm giá' });
    }
    res.json({ success: true, message: 'Xóa mã giảm giá thành công' });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể xóa mã giảm giá',
      error: error.message
    });
  }
};

exports.validateCoupon = async (req, res) => {
  if (!req.body.code || typeof req.body.order_amount === 'undefined') {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng cung cấp code và order_amount'
    });
  }

  try {
    const result = await CouponModel.validateCoupon({
      code: req.body.code,
      orderAmount: Number(req.body.order_amount)
    });
    res.status(result.valid ? 200 : 400).json({
      success: result.valid,
      ...result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể kiểm tra mã giảm giá',
      error: error.message
    });
  }
};


