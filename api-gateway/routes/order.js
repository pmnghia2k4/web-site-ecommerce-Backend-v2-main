const express = require('express');
const router = express.Router();
const { createProxyMiddleware } = require('http-proxy-middleware');
const authMiddleware = require('../middlewares/auth');
const validate = require('../middlewares/validate').validate;
const schemas = require('../middlewares/validate').schemas;
const { cacheMiddleware } = require('../middlewares/cache');

// Proxy configuration
const orderServiceProxy = createProxyMiddleware({
  target: process.env.ORDER_SERVICE_URL || 'http://localhost:3003',
  changeOrigin: true,
  pathRewrite: function (path, req) {
    // Remove /api/v1/orders prefix
    return path.replace(/^\/api\/v1\/orders/, '') || '/';
  },
  onError: (err, req, res) => {
    res.status(503).json({
      success: false,
      message: 'Order service is unavailable',
      error: err.message
    });
  }
});

// Tất cả routes đều yêu cầu authentication
router.use(authMiddleware);

router.get('/', cacheMiddleware(60), orderServiceProxy);
router.get('/:id', cacheMiddleware(60), orderServiceProxy);
router.post('/', validate(schemas.createOrder), orderServiceProxy);
router.put('/:id/status', orderServiceProxy);
router.delete('/:id', orderServiceProxy);

module.exports = router;

