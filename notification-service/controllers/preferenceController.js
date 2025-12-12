const PreferenceModel = require('../models/preferenceModel');

exports.getPreferences = async (req, res) => {
  if (!req.params.userId) {
    return res.status(400).json({ success: false, message: 'Thiếu userId' });
  }

  try {
    const prefs = await PreferenceModel.getPreferences(req.params.userId);
    res.json({ success: true, data: prefs });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy cài đặt thông báo',
      error: error.message
    });
  }
};

exports.updatePreferences = async (req, res) => {
  if (!req.params.userId) {
    return res.status(400).json({ success: false, message: 'Thiếu userId' });
  }

  try {
    const prefs = await PreferenceModel.updatePreferences(req.params.userId, req.body);
    res.json({
      success: true,
      message: 'Cập nhật cài đặt thông báo thành công',
      data: prefs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể cập nhật cài đặt thông báo',
      error: error.message
    });
  }
};


