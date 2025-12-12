const jwt = require('jsonwebtoken');

const UserModel = require('../models/userModel');
const { hashPassword, comparePassword } = require('../functions/password');

const signToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET || 'replace-me', { expiresIn: '24h' });

exports.healthCheck = (_req, res) => {
  res.json({
    status: 'UP',
    service: 'user-service',
    timestamp: new Date().toISOString()
  });
};

exports.register = async (req, res) => {
  const requiredFields = ['username', 'email', 'password', 'full_name'];
  const missing = requiredFields.filter((field) => !req.body[field]);

  if (missing.length) {
    return res.status(400).json({
      success: false,
      message: `Thiếu các trường bắt buộc: ${missing.join(', ')}`
    });
  }

  try {
    const existingEmail = await UserModel.findByEmail(req.body.email);
    if (existingEmail) {
      return res.status(400).json({ success: false, message: 'Email đã tồn tại' });
    }

    const existingUsername = await UserModel.findByUsername(req.body.username);
    if (existingUsername) {
      return res.status(400).json({ success: false, message: 'Username đã tồn tại' });
    }

    const password_hash = await hashPassword(req.body.password);
    const user = await UserModel.createUser({
      username: req.body.username,
      email: req.body.email,
      password_hash,
      full_name: req.body.full_name,
      phone: req.body.phone,
      avatar_url: req.body.avatar_url,
      role: req.body.role || 'customer',
      status: 'active'
    });

    const sanitized = UserModel.sanitizeUser(user);
    const token = signToken({ id: sanitized.id, email: sanitized.email, role: sanitized.role });

    res.status(201).json({
      success: true,
      message: 'Đăng ký thành công',
      data: { user: sanitized, token }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể đăng ký người dùng',
      error: error.message
    });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res
      .status(400)
      .json({ success: false, message: 'Vui lòng cung cấp email và mật khẩu' });
  }

  try {
    const user = await UserModel.findByEmail(email);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Thông tin đăng nhập không hợp lệ' });
    }

    const isValid = await comparePassword(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ success: false, message: 'Thông tin đăng nhập không hợp lệ' });
    }

    const sanitized = UserModel.sanitizeUser(user);
    const token = signToken({ id: sanitized.id, email: sanitized.email, role: sanitized.role });

    res.status(200).json({
      success: true,
      message: 'Đăng nhập thành công',
      data: { user: sanitized, token }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể đăng nhập',
      error: error.message
    });
  }
};


