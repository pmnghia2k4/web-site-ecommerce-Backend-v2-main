// const express = require('express');

// const router = express.Router();
// const productController = require('../controllers/productController');
// const reviewController = require('../controllers/reviewController');
// const upload = require('../functions/upload');

// router.get('/health', productController.healthCheck);
// router.get('/', productController.listProducts);
// router.get('/:id', productController.getProductById);
// router.post('/', upload.array('images', 8), productController.createProduct);
// router.put('/:id', upload.array('images', 8), productController.updateProduct);
// router.delete('/:id', productController.deleteProduct);
// router.put('/:id/stock', productController.updateStock);

// router.get('/:productId/reviews', reviewController.listReviews);
// router.post('/:productId/reviews', reviewController.createReview);
// router.put('/reviews/:reviewId/status', reviewController.updateReviewStatus);

// module.exports = router;

const express = require('express');

const router = express.Router();
const productController = require('../controllers/productController');
const reviewController = require('../controllers/reviewController');
const upload = require('../functions/upload');

router.get('/health', productController.healthCheck);
router.get('/', productController.listProducts);
router.get('/:id', productController.getProductById);
router.post('/', upload.array('images', 10), productController.createProduct);
router.put('/:id', upload.array('images', 10), productController.updateProduct);
router.delete('/:id', productController.deleteProduct);
router.put('/:id/stock', productController.updateStock);
router.get('/:id/download-image', productController.downloadProductImage);

router.get('/:productId/reviews', reviewController.listReviews);
router.post('/:productId/reviews', reviewController.createReview);
router.put('/reviews/:reviewId/status', reviewController.updateReviewStatus);

module.exports = router;