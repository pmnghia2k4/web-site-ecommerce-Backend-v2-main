const express = require('express');

const router = express.Router();
const orderController = require('../controllers/orderController');

router.get('/health', orderController.healthCheck);
router.get('/', orderController.listOrders);
router.get('/:id', orderController.getOrderById);
router.post('/', orderController.createOrder);
router.put('/:id/status', orderController.updateOrderStatus);
router.delete('/:id', orderController.deleteOrder);

// Routes cho gửi email
router.post('/:id/send-invoice', orderController.sendInvoice);
router.post('/:id/send-confirmation', orderController.sendConfirmation);
router.post('/:id/send-email-auto', orderController.sendInvoiceAuto);

// Route chuyên biệt: xác nhận thanh toán và gửi email hóa đơn
router.post('/:id/confirm-payment', orderController.confirmPaymentAndSendInvoice);

module.exports = router;
