const UserModel = require('../models/userModel');
const ProfileModel = require('../models/profileModel');

exports.getProfile = async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }

    const profile = await ProfileModel.getProfileByUserId(req.params.id);
    res.json({
      success: true,
      data: profile || { user_id: Number(req.params.id) }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy hồ sơ người dùng',
      error: error.message
    });
  }
};

exports.upsertProfile = async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }

    const profile = await ProfileModel.upsertProfile(req.params.id, req.body);
    res.json({
      success: true,
      message: 'Lưu hồ sơ thành công',
      data: profile
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể cập nhật hồ sơ',
      error: error.message
    });
  }
};


