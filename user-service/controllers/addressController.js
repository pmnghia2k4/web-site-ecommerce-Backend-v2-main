const UserModel = require('../models/userModel');
const AddressModel = require('../models/addressModel');

const requiredFields = ['full_name', 'address_line1', 'city', 'postal_code', 'country'];

exports.listAddresses = async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }

    const addresses = await AddressModel.listAddresses(req.params.id);
    res.json({ success: true, data: addresses });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy danh sách địa chỉ',
      error: error.message
    });
  }
};

exports.createAddress = async (req, res) => {
  const missing = requiredFields.filter((field) => !req.body[field]);
  if (missing.length) {
    return res
      .status(400)
      .json({ success: false, message: `Thiếu các trường: ${missing.join(', ')}` });
  }

  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }

    const address = await AddressModel.createAddress(req.params.id, req.body);
    res.status(201).json({
      success: true,
      message: 'Thêm địa chỉ thành công',
      data: address
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể tạo địa chỉ',
      error: error.message
    });
  }
};

exports.updateAddress = async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }

    const updated = await AddressModel.updateAddress(req.params.id, req.params.addressId, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy địa chỉ' });
    }

    res.json({
      success: true,
      message: 'Cập nhật địa chỉ thành công',
      data: updated
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể cập nhật địa chỉ',
      error: error.message
    });
  }
};

exports.deleteAddress = async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }

    const deleted = await AddressModel.deleteAddress(req.params.id, req.params.addressId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy địa chỉ' });
    }

    res.json({ success: true, message: 'Xóa địa chỉ thành công' });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể xóa địa chỉ',
      error: error.message
    });
  }
};


