const express = require('express');
const router = express.Router();
const { createProxyMiddleware } = require('http-proxy-middleware');
const authMiddleware = require('../middlewares/auth');
const { cacheMiddleware } = require('../middlewares/cache');

// Proxy configuration
const notificationServiceProxy = createProxyMiddleware({
  target: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3005',
  changeOrigin: true,
  pathRewrite: function (path, req) {
    // Remove /api/v1/notifications prefix
    return path.replace(/^\/api\/v1\/notifications/, '') || '/';
  },
  onError: (err, req, res) => {
    res.status(503).json({
      success: false,
      message: 'Notification service is unavailable',
      error: err.message
    });
  }
});

// Tất cả routes đều yêu cầu authentication
router.use(authMiddleware);

router.get('/', cacheMiddleware(30), notificationServiceProxy);
router.get('/:id', cacheMiddleware(30), notificationServiceProxy);
router.put('/:id/read', notificationServiceProxy);
router.delete('/:id', notificationServiceProxy);

module.exports = router;

