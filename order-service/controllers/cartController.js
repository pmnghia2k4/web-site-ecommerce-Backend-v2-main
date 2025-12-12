const CartModel = require('../models/cartModel');

exports.listCart = async (req, res) => {
  if (!req.params.userId) {
    return res.status(400).json({ success: false, message: 'Thiếu userId' });
  }

  try {
    const cart = await CartModel.listCartItems(req.params.userId);
    res.json({ success: true, data: cart });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy giỏ hàng',
      error: error.message
    });
  }
};

exports.addOrUpdateItem = async (req, res) => {
  if (!req.params.userId) {
    return res.status(400).json({ success: false, message: 'Thiếu userId' });
  }
  if (!req.body.product_id) {
    return res.status(400).json({ success: false, message: 'Thiếu product_id' });
  }

  try {
    const item = await CartModel.upsertCartItem(req.params.userId, req.body);
    res.status(201).json({
      success: true,
      message: 'Đã thêm/cập nhật sản phẩm trong giỏ hàng',
      data: item
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể cập nhật giỏ hàng',
      error: error.message
    });
  }
};

exports.updateQuantity = async (req, res) => {
  if (!req.params.userId || !req.params.productId) {
    return res.status(400).json({ success: false, message: 'Thiếu userId hoặc productId' });
  }
  if (typeof req.body.quantity === 'undefined') {
    return res.status(400).json({ success: false, message: 'Thiếu quantity' });
  }

  try {
    const item = await CartModel.updateQuantity(
      req.params.userId,
      req.params.productId,
      req.body.quantity
    );
    if (!item) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm trong giỏ' });
    }
    res.json({
      success: true,
      message: 'Cập nhật số lượng thành công',
      data: item
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể cập nhật giỏ hàng',
      error: error.message
    });
  }
};

exports.removeItem = async (req, res) => {
  try {
    const removed = await CartModel.removeItem(req.params.userId, req.params.productId);
    if (!removed) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm trong giỏ' });
    }
    res.json({ success: true, message: 'Đã xóa sản phẩm khỏi giỏ hàng' });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể xóa sản phẩm khỏi giỏ',
      error: error.message
    });
  }
};

exports.clearCart = async (req, res) => {
  try {
    await CartModel.clearCart(req.params.userId);
    res.json({ success: true, message: 'Đã làm trống giỏ hàng' });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể làm trống giỏ hàng',
      error: error.message
    });
  }
};


