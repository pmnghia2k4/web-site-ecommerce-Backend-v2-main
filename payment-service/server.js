const app = require('./app');

const PORT = process.env.PORT || 3004;

app.listen(PORT, () => {
  console.log(`💳 Payment Service đang chạy tại http://localhost:${PORT}`);
});

