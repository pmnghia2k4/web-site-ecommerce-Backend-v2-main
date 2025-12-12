const ShipmentModel = require('../models/shipmentModel');
const OrderModel = require('../models/orderModel');

exports.listShipments = async (req, res) => {
  try {
    const shipments = await ShipmentModel.listShipments(req.query);
    res.json({ success: true, data: shipments });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy thông tin giao hàng',
      error: error.message
    });
  }
};

exports.createShipment = async (req, res) => {
  if (!req.body.order_id) {
    return res.status(400).json({ success: false, message: 'Thiếu order_id' });
  }

  try {
    const order = await OrderModel.getOrderById(req.body.order_id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
    }

    const shipment = await ShipmentModel.createShipment(req.body);
    res.status(201).json({
      success: true,
      message: 'Tạo shipment thành công',
      data: shipment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể tạo shipment',
      error: error.message
    });
  }
};

exports.updateShipment = async (req, res) => {
  try {
    const shipment = await ShipmentModel.updateShipment(req.params.id, req.body);
    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy shipment' });
    }
    res.json({
      success: true,
      message: 'Cập nhật shipment thành công',
      data: shipment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể cập nhật shipment',
      error: error.message
    });
  }
};

exports.deleteShipment = async (req, res) => {
  try {
    const deleted = await ShipmentModel.deleteShipment(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy shipment' });
    }
    res.json({ success: true, message: 'Xóa shipment thành công' });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể xóa shipment',
      error: error.message
    });
  }
};

exports.listTrackingLogs = async (req, res) => {
  try {
    const logs = await ShipmentModel.listTrackingLogs(req.params.id);
    res.json({ success: true, data: logs });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể lấy log vận chuyển',
      error: error.message
    });
  }
};

exports.addTrackingLog = async (req, res) => {
  try {
    const shipment = await ShipmentModel.findById(req.params.id);
    if (!shipment) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy shipment' });
    }

    const log = await ShipmentModel.addTrackingLog(req.params.id, req.body);
    res.status(201).json({
      success: true,
      message: 'Thêm log vận chuyển thành công',
      data: log
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Không thể thêm log vận chuyển',
      error: error.message
    });
  }
};


