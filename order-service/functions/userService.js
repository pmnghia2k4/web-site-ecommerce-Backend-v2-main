/**
 * Service để lấy thông tin khách hàng từ user-service
 * Hỗ trợ lấy email và tên khách hàng để gửi email
 */

const fetch = require('node-fetch'); // Nếu dùng Node < 18

const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://localhost:3001';

/**
 * Lấy thông tin khách hàng từ user-service
 * @param {number} userId - ID của khách hàng
 * @returns {Promise<Object>} - Thông tin khách hàng (email, full_name, v.v.)
 */
const getUserInfo = async (userId) => {
  try {
    const response = await fetch(`${USER_SERVICE_URL}/users/${userId}`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch user info: ${response.statusText}`);
    }

    const data = await response.json();
    
    if (data.success && data.data) {
      return {
        email: data.data.email,
        fullName: data.data.full_name,
        userId: data.data.id,
        phone: data.data.phone
      };
    } else {
      throw new Error('Invalid response format from user-service');
    }
  } catch (error) {
    console.error('Error fetching user info:', error.message);
    throw error;
  }
};

/**
 * Lấy email của khách hàng
 * @param {number} userId - ID của khách hàng
 * @returns {Promise<string>} - Email của khách hàng
 */
const getUserEmail = async (userId) => {
  try {
    const userInfo = await getUserInfo(userId);
    return userInfo.email;
  } catch (error) {
    console.error('Error getting user email:', error.message);
    throw error;
  }
};

module.exports = {
  getUserInfo,
  getUserEmail
};
