const express = require('express');
const router = express.Router();
const { createProxyMiddleware } = require('http-proxy-middleware');
const authMiddleware = require('../middlewares/auth');
const validate = require('../middlewares/validate').validate;
const schemas = require('../middlewares/validate').schemas;
const { cacheMiddleware } = require('../middlewares/cache');

// Proxy configuration
const paymentServiceProxy = createProxyMiddleware({
  target: process.env.PAYMENT_SERVICE_URL || 'http://localhost:3004',
  changeOrigin: true,
  pathRewrite: function (path, req) {
    // Remove /api/v1/payments prefix
    return path.replace(/^\/api\/v1\/payments/, '') || '/';
  },
  onError: (err, req, res) => {
    res.status(503).json({
      success: false,
      message: 'Payment service is unavailable',
      error: err.message
    });
  }
});

// Tất cả routes đều yêu cầu authentication
router.use(authMiddleware);

router.get('/', cacheMiddleware(30), paymentServiceProxy);
router.get('/:id', cacheMiddleware(30), paymentServiceProxy);
router.post('/', validate(schemas.createPayment), paymentServiceProxy);
router.post('/:id/verify', paymentServiceProxy);

module.exports = router;

