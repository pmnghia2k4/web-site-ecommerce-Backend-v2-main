const express = require('express');
const router = express.Router();
const { createProxyMiddleware } = require('http-proxy-middleware');
const authMiddleware = require('../middlewares/auth');
const validate = require('../middlewares/validate').validate;
const schemas = require('../middlewares/validate').schemas;
const { cacheMiddleware, clearCache } = require('../middlewares/cache');


// Proxy configuration
const productServiceProxy = createProxyMiddleware({
  target: process.env.PRODUCT_SERVICE_URL || 'http://localhost:3002',
  changeOrigin: true,
  pathRewrite: function (path, req) {
    // Remove /api/v1/products prefix
    return path.replace(/^\/api\/v1\/products/, '') || '/';
  },
  onError: (err, req, res) => {
    res.status(503).json({
      success: false,
      message: 'Product service is unavailable',
      error: err.message
    });
  }
});

// http://localhost:3000/api/v1/products/categories
// http://localhost:3002/api/categories

// Public routes (no auth required)
router.get('/', cacheMiddleware(300), productServiceProxy); // Cache 5 minutes
router.get('/:id', cacheMiddleware(300), productServiceProxy);

// Protected routes (require auth)
router.use(authMiddleware);

// Clear cache before modifying data
router.post('/', validate(schemas.createProduct), (req, res, next) => {
  clearCache('/api/v1/products');
  next();
}, productServiceProxy);

router.put('/:id', validate(schemas.updateProduct), (req, res, next) => {
  clearCache('/api/v1/products');
  next();
}, productServiceProxy);

router.delete('/:id', (req, res, next) => {
  clearCache('/api/v1/products');
  next();
}, productServiceProxy);

module.exports = router;

