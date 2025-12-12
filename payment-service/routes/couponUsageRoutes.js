const express = require('express');

const router = express.Router();
const couponUsageController = require('../controllers/couponUsageController');

router.get('/', couponUsageController.listUsage);
router.post('/', couponUsageController.recordUsage);

module.exports = router;


