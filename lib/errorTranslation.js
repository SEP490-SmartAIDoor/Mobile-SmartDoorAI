// errorTranslation.js - Dịch các thông báo lỗi từ tiếng Anh sang tiếng Việt

const errorMessages = {
  // EmployeeLoginAsync errors
  "Invalid request": "Yêu cầu không hợp lệ",
  "Invalid employee credentials": "Thông tin đăng nhập không chính xác",
  "Employee account is not active": "Tài khoản nhân viên chưa được kích hoạt",
  "Login successfully": "Đăng nhập thành công",

  // RefreshToken errors
  "Invalid token request.": "Yêu cầu token không hợp lệ.",
  "Invalid access token.": "Token truy cập không hợp lệ.",
  "Invalid access token claims.": "Thông tin xác thực trong token không hợp lệ.",
  "Invalid or expired refresh token.": "Token làm mới không hợp lệ hoặc đã hết hạn.",
  "User not found.": "Không tìm thấy người dùng.",
  "Employee accounts cannot use web tokens.": "Tài khoản nhân viên không thể sử dụng token web.",

  // Auth related errors
  "No stored tokens found": "Không tìm thấy token đã lưu",
  "Token refresh failed": "Làm mới token thất bại",
  "Error getting auth headers": "Lỗi khi lấy headers xác thực",
  "Request failed with status": "Yêu cầu thất bại với mã trạng thái",

  // Generic errors
  "Network request failed": "Kết nối mạng thất bại",
  "Login failed": "Đăng nhập thất bại",
  "Request failed": "Yêu cầu thất bại",
  "Error during logout": "Lỗi trong quá trình đăng xuất",
  "Failed to log out. Please try again.": "Đăng xuất thất bại. Vui lòng thử lại.",
  "Account does not exist. Please register an account!": "Tài khoản không tồn tại. Vui lòng đăng ký tài khoản!",
  "Invalid credentials, please check your email or password!": "Thông tin đăng nhập không chính xác, vui lòng kiểm tra email hoặc mật khẩu!",
  "Account not verified!": "Tài khoản chưa được xác minh!"
};

/**
 * Dịch thông báo lỗi từ tiếng Anh sang tiếng Việt
 * @param {string} englishMessage - Thông báo lỗi bằng tiếng Anh
 * @returns {string} - Thông báo lỗi bằng tiếng Việt hoặc thông báo gốc nếu không tìm thấy bản dịch
 */
export const translateError = (englishMessage) => {
  if (!englishMessage) return "Đã xảy ra lỗi không xác định";

  if (errorMessages[englishMessage]) {
    return errorMessages[englishMessage];
  }

  for (const key in errorMessages) {
    if (englishMessage.includes(key)) {
      return englishMessage.replace(key, errorMessages[key]);
    }
  }

  return englishMessage;
};

export default translateError;