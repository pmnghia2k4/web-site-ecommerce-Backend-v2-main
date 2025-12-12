const SearchHistoryModel = require('../models/searchHistoryModel');

exports.listSearchHistory = async (req, res) => {
  try {
    const result = await SearchHistoryModel.listSearchHistory(req.query);
    res.json({
      success: true,
      data: result.data,
      pagination: result.pagination
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy lịch sử tìm kiếm',
      error: error.message
    });
  }
};

exports.createSearchHistory = async (req, res) => {
  const required = ['search_keyword'];
  const missing = required.filter((field) => !req.body[field]);

  if (missing.length) {
    return res.status(400).json({
      success: false,
      message: `Thiếu các trường bắt buộc: ${missing.join(', ')}`
    });
  }

  try {
    const searchHistory = await SearchHistoryModel.createSearchHistory(req.body);
    res.status(201).json({
      success: true,
      message: 'Lưu lịch sử tìm kiếm thành công',
      data: searchHistory
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lưu lịch sử tìm kiếm',
      error: error.message
    });
  }
};

exports.getPopularSearches = async (req, res) => {
  try {
    const limit = Number(req.query.limit) || 10;
    const popularSearches = await SearchHistoryModel.getPopularSearches(limit);
    res.json({
      success: true,
      data: popularSearches
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy từ khóa tìm kiếm phổ biến',
      error: error.message
    });
  }
};

