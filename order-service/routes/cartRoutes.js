const express = require('express');

const router = express.Router();
const cartController = require('../controllers/cartController');

router.get('/:userId', cartController.listCart);
router.post('/:userId', cartController.addOrUpdateItem);
router.put('/:userId/:productId', cartController.updateQuantity);
router.delete('/:userId/:productId', cartController.removeItem);
router.delete('/:userId', cartController.clearCart);

module.exports = router;


