const NotificationModel = require('../models/notificationModel');

exports.healthCheck = (_req, res) => {
  res.json({
    status: 'UP',
    service: 'notification-service',
    timestamp: new Date().toISOString()
  });
};

exports.listNotifications = async (req, res) => {
  try {
    const result = await NotificationModel.listNotifications(req.query);
    res.json({
      success: true,
      data: result.data,
      pagination: result.pagination
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy thông báo',
      error: error.message
    });
  }
};

exports.getNotificationById = async (req, res) => {
  try {
    const notification = await NotificationModel.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy thông báo' });
    }
    res.json({ success: true, data: notification });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy thông báo',
      error: error.message
    });
  }
};

exports.createNotification = async (req, res) => {
  const required = ['user_id', 'notification_type', 'title', 'message'];
  const missing = required.filter((field) => !req.body[field]);

  if (missing.length) {
    return res.status(400).json({
      success: false,
      message: `Thiếu các trường: ${missing.join(', ')}`
    });
  }

  try {
    const notification = await NotificationModel.createNotification(req.body);
    res.status(201).json({
      success: true,
      message: 'Tạo thông báo thành công',
      data: notification
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể tạo thông báo',
      error: error.message
    });
  }
};

exports.markAsRead = async (req, res) => {
  try {
    const notification = await NotificationModel.markAsRead(req.params.id);
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy thông báo' });
    }
    res.json({
      success: true,
      message: 'Đánh dấu đã đọc',
      data: notification
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể cập nhật thông báo',
      error: error.message
    });
  }
};

exports.deleteNotification = async (req, res) => {
  try {
    const deleted = await NotificationModel.deleteNotification(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy thông báo' });
    }
    res.json({ success: true, message: 'Đã xóa thông báo' });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể xóa thông báo',
      error: error.message
    });
  }
};


