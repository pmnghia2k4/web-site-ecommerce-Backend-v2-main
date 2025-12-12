const ReviewModel = require('../models/reviewModel');

exports.listReviews = async (req, res) => {
  try {
    const reviews = await ReviewModel.getReviewsByProduct(req.params.productId, req.query.status);
    res.json({ success: true, data: reviews });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy danh sách đánh giá',
      error: error.message
    });
  }
};

exports.createReview = async (req, res) => {
  if (!req.body.user_id || !req.body.rating) {
    return res.status(400).json({
      success: false,
      message: 'user_id và rating là bắt buộc'
    });
  }

  try {
    const review = await ReviewModel.createReview(req.params.productId, req.body);
    res.status(201).json({
      success: true,
      message: 'Tạo đánh giá thành công',
      data: review
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể tạo đánh giá',
      error: error.message
    });
  }
};

exports.updateReviewStatus = async (req, res) => {
  if (!req.body.status) {
    return res.status(400).json({
      success: false,
      message: 'Thiếu trạng thái mới'
    });
  }

  try {
    const review = await ReviewModel.updateReviewStatus(req.params.reviewId, req.body.status);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đánh giá'
      });
    }
    res.json({
      success: true,
      message: 'Cập nhật trạng thái đánh giá thành công',
      data: review
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể cập nhật đánh giá',
      error: error.message
    });
  }
};


