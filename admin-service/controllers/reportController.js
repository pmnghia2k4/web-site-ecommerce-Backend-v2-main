const ReportModel = require('../models/reportModel');

exports.listReports = async (req, res) => {
  try {
    const result = await ReportModel.listReports(req.query);
    res.json({
      success: true,
      data: result.data,
      pagination: result.pagination
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy danh sách báo cáo',
      error: error.message
    });
  }
};

exports.getReportById = async (req, res) => {
  try {
    const report = await ReportModel.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy báo cáo' });
    }
    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy thông tin báo cáo',
      error: error.message
    });
  }
};

exports.generateReport = async (req, res) => {
  const required = ['report_type'];
  const missing = required.filter((field) => !req.body[field]);

  if (missing.length) {
    return res.status(400).json({
      success: false,
      message: `Thiếu các trường bắt buộc: ${missing.join(', ')}`
    });
  }

  try {
    const report = await ReportModel.createReport(req.body);
    res.status(201).json({
      success: true,
      message: 'Tạo báo cáo thành công',
      data: report
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể tạo báo cáo',
      error: error.message
    });
  }
};

exports.deleteReport = async (req, res) => {
  try {
    const deleted = await ReportModel.deleteReport(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy báo cáo' });
    }
    res.json({ success: true, message: 'Xóa báo cáo thành công' });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể xóa báo cáo',
      error: error.message
    });
  }
};

