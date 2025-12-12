const WishlistModel = require('../models/wishlistModel');

exports.listWishlists = async (req, res) => {
  if (!req.params.userId) {
    return res.status(400).json({ success: false, message: 'Thiếu userId' });
  }

  try {
    const wishlists = await WishlistModel.listWishlists(req.params.userId);
    res.json({ success: true, data: wishlists });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy danh sách yêu thích',
      error: error.message
    });
  }
};

exports.addToWishlist = async (req, res) => {
  if (!req.params.userId || !req.body.product_id) {
    return res.status(400).json({ success: false, message: 'Thiếu userId hoặc product_id' });
  }

  try {
    const entry = await WishlistModel.addToWishlist(req.params.userId, req.body.product_id);
    res.status(201).json({
      success: true,
      message: 'Đã thêm vào danh sách yêu thích',
      data: entry
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể thêm sản phẩm vào danh sách yêu thích',
      error: error.message
    });
  }
};

exports.removeFromWishlist = async (req, res) => {
  try {
    const removed = await WishlistModel.removeFromWishlist(
      req.params.userId,
      req.params.productId
    );
    if (!removed) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy mục yêu thích' });
    }
    res.json({ success: true, message: 'Đã xóa khỏi danh sách yêu thích' });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể xóa khỏi danh sách yêu thích',
      error: error.message
    });
  }
};


