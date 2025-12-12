const transporter = require('../config/email');

/**
 * Gửi email hóa đơn đến khách hàng
 * @param {Object} options - Các thông số gửi email
 * @param {string} options.email - Email khách hàng
 * @param {string} options.customerName - Tên khách hàng
 * @param {Object} options.order - Thông tin đơn hàng
 * @param {Array} options.orderItems - Danh sách sản phẩm trong đơn hàng
 * @param {Object} options.shippingAddress - Địa chỉ giao hàng
 * @returns {Promise<Object>} - Kết quả gửi email
 */
const sendInvoiceEmail = async (options) => {
  try {
    const {
      email,
      customerName,
      order,
      orderItems = [],
      shippingAddress
    } = options;

    // Kiểm tra thông tin bắt buộc
    if (!email || !customerName || !order) {
      throw new Error('Thiếu thông tin cần thiết: email, customerName hoặc order');
    }

    // Tính tổng số tiền
    const itemsTotal = orderItems.reduce(
      (sum, item) => sum + item.quantity * item.unit_price,
      0
    );
    const discountAmount = order.discount_amount || 0;
    const shippingFee = order.shipping_fee || 0;
    const finalAmount = itemsTotal - discountAmount + shippingFee;

    // Tạo nội dung email HTML
    const htmlContent = `
      <div style="font-family: 'Arial', sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto;">
        <!-- Header -->
        <div style="background-color: #f8f9fa; padding: 20px; text-align: center; border-bottom: 3px solid #007bff;">
          <h1 style="color: #007bff; margin: 0;">HÓA ĐƠN ĐẶT HÀNG</h1>
          <p style="margin: 5px 0; color: #666;">Cảm ơn bạn đã mua hàng</p>
        </div>

        <!-- Thông tin khách hàng -->
        <div style="padding: 20px;">
          <h2 style="color: #333; border-bottom: 2px solid #007bff; padding-bottom: 10px;">Thông Tin Đơn Hàng</h2>
          <p><strong>Mã đơn hàng:</strong> <span style="color: #007bff; font-weight: bold;">${order.order_number}</span></p>
          <p><strong>Ngày đặt hàng:</strong> ${new Date(order.created_at).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })}</p>
          <p><strong>Trạng thái:</strong> <span style="color: #28a745; font-weight: bold;">${order.status === 'pending' ? 'Đang xử lý' : order.status}</span></p>
          <p><strong>Trạng thái thanh toán:</strong> <span style="color: ${order.payment_status === 'paid' ? '#28a745' : '#dc3545'}; font-weight: bold;">${order.payment_status === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}</span></p>
        </div>

        <!-- Thông tin khách hàng -->
        <div style="padding: 0 20px;">
          <h3 style="color: #333;">Thông Tin Giao Hàng</h3>
          <p><strong>Tên khách hàng:</strong> ${customerName}</p>
          ${shippingAddress ? `
            <p><strong>Địa chỉ:</strong> ${shippingAddress.address_line1}${shippingAddress.address_line2 ? ', ' + shippingAddress.address_line2 : ''}, ${shippingAddress.city}, ${shippingAddress.state_province || ''}, ${shippingAddress.postal_code}, ${shippingAddress.country}</p>
            <p><strong>Số điện thoại:</strong> ${shippingAddress.phone}</p>
          ` : ''}
        </div>

        <!-- Chi tiết sản phẩm -->
        <div style="padding: 0 20px; margin-top: 20px;">
          <h3 style="color: #333;">Chi Tiết Sản Phẩm</h3>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
            <thead>
              <tr style="background-color: #007bff; color: white;">
                <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Sản Phẩm</th>
                <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">Số Lượng</th>
                <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">Đơn Giá</th>
                <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">Tổng</th>
              </tr>
            </thead>
            <tbody>
              ${orderItems.map(item => `
                <tr>
                  <td style="padding: 10px; border: 1px solid #ddd;">${item.product_name}</td>
                  <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${item.quantity}</td>
                  <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">₫${item.unit_price.toLocaleString('vi-VN')}</td>
                  <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">₫${(item.quantity * item.unit_price).toLocaleString('vi-VN')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <!-- Tóm tắt thanh toán -->
        <div style="padding: 0 20px; background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
            <span>Tổng tiền hàng:</span>
            <span>₫${itemsTotal.toLocaleString('vi-VN')}</span>
          </div>
          ${discountAmount > 0 ? `
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px; color: #28a745;">
              <span>Giảm giá:</span>
              <span>-₫${discountAmount.toLocaleString('vi-VN')}</span>
            </div>
          ` : ''}
          ${shippingFee > 0 ? `
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
              <span>Phí giao hàng:</span>
              <span>₫${shippingFee.toLocaleString('vi-VN')}</span>
            </div>
          ` : ''}
          <div style="display: flex; justify-content: space-between; font-size: 18px; font-weight: bold; color: #007bff; border-top: 2px solid #ddd; padding-top: 10px;">
            <span>Tổng cộng:</span>
            <span>₫${finalAmount.toLocaleString('vi-VN')}</span>
          </div>
        </div>

        <!-- Footer -->
        <div style="padding: 20px; background-color: #f8f9fa; text-align: center; border-top: 1px solid #ddd; margin-top: 20px;">
          <p style="color: #666; margin: 5px 0;">Nếu bạn có bất kỳ câu hỏi nào, vui lòng liên hệ với chúng tôi.</p>
          <p style="color: #999; margin: 5px 0; font-size: 12px;">© ${new Date().getFullYear()} E-Commerce. All rights reserved.</p>
        </div>
      </div>
    `;

    // Gửi email
    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: email,
      subject: `Hóa đơn đặt hàng #${order.order_number} - E-Commerce`,
      html: htmlContent,
      text: `Hóa đơn đơn hàng ${order.order_number} cho ${customerName}`
    };

    const result = await transporter.sendMail(mailOptions);
    
    console.log(`✅ Email hóa đơn đã gửi thành công đến ${email}`);
    
    return {
      success: true,
      message: 'Email hóa đơn đã gửi thành công',
      messageId: result.messageId
    };
  } catch (error) {
    console.error('❌ Lỗi khi gửi email:', error.message);
    return {
      success: false,
      message: 'Lỗi khi gửi email',
      error: error.message
    };
  }
};

/**
 * Gửi email xác nhận đơn hàng
 */
const sendOrderConfirmationEmail = async (options) => {
  try {
    const {
      email,
      customerName,
      order,
      orderItems = []
    } = options;

    if (!email || !customerName || !order) {
      throw new Error('Thiếu thông tin cần thiết');
    }

    const htmlContent = `
      <div style="font-family: 'Arial', sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #f8f9fa; padding: 20px; text-align: center; border-bottom: 3px solid #28a745;">
          <h1 style="color: #28a745; margin: 0;">ĐƠN HÀNG ĐÃ ĐƯỢC XÁC NHẬN</h1>
          <p style="margin: 5px 0; color: #666;">Cảm ơn bạn đã đặt hàng</p>
        </div>

        <div style="padding: 20px;">
          <p>Xin chào <strong>${customerName}</strong>,</p>
          <p>Chúng tôi đã nhận được đơn hàng của bạn. Mã đơn hàng là: <strong style="color: #28a745;">${order.order_number}</strong></p>
          <p>Bạn sẽ nhận được email thông báo khi chúng tôi chuẩn bị giao hàng cho bạn.</p>
        </div>

        <div style="padding: 0 20px; margin-top: 20px;">
          <h3 style="color: #333;">Tóm Tắt Đơn Hàng</h3>
          <ul style="background-color: #f8f9fa; padding: 15px;">
            <li><strong>Mã đơn hàng:</strong> ${order.order_number}</li>
            <li><strong>Ngày đặt hàng:</strong> ${new Date(order.created_at).toLocaleDateString('vi-VN')}</li>
            <li><strong>Tổng cộng:</strong> ₫${order.final_amount.toLocaleString('vi-VN')}</li>
            <li><strong>Trạng thái:</strong> Đang xử lý</li>
          </ul>
        </div>

        <div style="padding: 0 20px; text-align: center; margin-top: 30px;">
          <p style="color: #666;">Nếu bạn có câu hỏi, vui lòng liên hệ với chúng tôi.</p>
        </div>

        <div style="padding: 20px; background-color: #f8f9fa; text-align: center; border-top: 1px solid #ddd; margin-top: 20px;">
          <p style="color: #999; margin: 5px 0; font-size: 12px;">© ${new Date().getFullYear()} E-Commerce. All rights reserved.</p>
        </div>
      </div>
    `;

    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: email,
      subject: `Xác nhận đơn hàng #${order.order_number}`,
      html: htmlContent,
      text: `Xác nhận đơn hàng ${order.order_number}`
    };

    const result = await transporter.sendMail(mailOptions);
    
    console.log(`✅ Email xác nhận đơn hàng đã gửi đến ${email}`);
    
    return {
      success: true,
      message: 'Email xác nhận đơn hàng đã gửi thành công',
      messageId: result.messageId
    };
  } catch (error) {
    console.error('❌ Lỗi khi gửi email xác nhận:', error.message);
    return {
      success: false,
      message: 'Lỗi khi gửi email xác nhận',
      error: error.message
    };
  }
};

module.exports = {
  sendInvoiceEmail,
  sendOrderConfirmationEmail
};
