const express = require('express');

const router = express.Router();
const reportController = require('../controllers/reportController');

router.get('/', reportController.listReports);
router.post('/generate', reportController.generateReport); // Phải đặt trước /:id
router.get('/:id', reportController.getReportById);
router.delete('/:id', reportController.deleteReport);

module.exports = router;

