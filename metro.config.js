const { getDefaultConfig } = require('expo/metro-config');

// Lấy cấu hình mặc định
const config = getDefaultConfig(__dirname);

// Thêm các tùy chỉnh của bạn
config.resolver.blacklistRE = [
  /assets\/images\/news[2,3,6]\.png$/,
];

// Xuất cấu hình đã được sửa đổi
module.exports = config;