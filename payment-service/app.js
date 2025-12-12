const express = require('express');
const cors = require('cors');

require('dotenv').config();
require('./config/database');

const paymentRoutes = require('./routes/paymentRoutes');
const couponRoutes = require('./routes/couponRoutes');
const refundRoutes = require('./routes/refundRoutes');
const couponUsageRoutes = require('./routes/couponUsageRoutes');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/payments', paymentRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/coupon-usage', couponUsageRoutes);
app.use('/api/refunds', refundRoutes);

module.exports = app;


