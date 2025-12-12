const express = require('express');

const router = express.Router();
const couponController = require('../controllers/couponController');

router.get('/', couponController.listCoupons);
router.get('/code/:code', couponController.getCouponByCode);
router.get('/:id', couponController.getCouponById);
router.post('/', couponController.createCoupon);
router.put('/:id', couponController.updateCoupon);
router.delete('/:id', couponController.deleteCoupon);
router.post('/validate', couponController.validateCoupon);

module.exports = router;


