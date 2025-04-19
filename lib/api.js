import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  BASE_URL,
  TIMEOUT_CONFIG,
} from "../environment/environment.Development.js";
import { refreshToken, isTokenExpired, getTokens, AUTH_KEYS } from "./auth";
import { translateError } from "./errorTranslation";

const api = {
  baseURL: BASE_URL,
  defaultHeaders: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: TIMEOUT_CONFIG.apiTimeout,

  async executeRequest(method, endpoint, data = null, options = {}) {
    let retryCount = 0;
    const maxRetries = 1;

    while (retryCount <= maxRetries) {
      try {
        console.log(`${method} request to ${endpoint}, attempt ${retryCount + 1}`);

        const { accessToken, refreshToken: refreshTokenValue } = await getTokens();

        if (!accessToken) {
          console.error("No access token available for request");
          throw new Error("Không tìm thấy token xác thực");
        }

        const tokenExpired = await isTokenExpired();
        if (tokenExpired && retryCount === 0) {
          if (!refreshTokenValue) {
            console.error("No refresh token available, cannot refresh");
            throw new Error("Phiên đăng nhập hết hạn, vui lòng đăng nhập lại");
          }

          console.log("Token expired before request, refreshing first...");
          try {
            await refreshToken();
            console.log("Pre-request token refresh successful");
          } catch (refreshError) {
            console.warn("Pre-request token refresh failed, continuing with current token:", refreshError.message);
          }
        }

        const currentToken = await AsyncStorage.getItem(AUTH_KEYS.ACCESS_TOKEN);
        const authHeaders = currentToken ? { Authorization: `Bearer ${currentToken}` } : {};

        console.log(`Request auth header exists: ${!!authHeaders.Authorization}`);

        const url = `${this.baseURL}${endpoint}`;

        const requestOptions = {
          method: method,
          headers: {
            ...this.defaultHeaders,
            ...authHeaders,
            ...options.headers,
          },
          ...options,
        };

        if (method !== 'GET' && data) {
          requestOptions.body = JSON.stringify(data);
        }

        console.log(`Sending ${method} request to ${url}`);
        const response = await fetch(url, requestOptions);
        console.log(`Response status: ${response.status} for ${endpoint}`);

        if (response.status === 401) {
          console.warn(`Authentication error (401) for ${endpoint}`);
          if (retryCount < maxRetries) {
            try {
              await refreshToken();
              retryCount++;
              continue;
            } catch (refreshError) {
              console.error("Failed to refresh token after 401:", refreshError);
              throw new Error("Phiên đăng nhập hết hạn, vui lòng đăng nhập lại");
            }
          }
        } else if (response.status === 403) {
          console.warn(`Authorization error (403) for ${endpoint}`);
          if (retryCount < maxRetries) {
            try {
              await refreshToken();
              retryCount++;
              continue;
            } catch (refreshError) {
              console.error("Failed to refresh token after 403:", refreshError);
            }
          }
          throw new Error("Bạn không có quyền truy cập tài nguyên này");
        }

        // Xử lý response
        const contentType = response.headers.get("content-type");
        let responseData;

        if (contentType && contentType.includes("application/json")) {
          responseData = await response.json();
        } else {
          responseData = { data: await response.text() };
        }

        if (!response.ok) {
          console.error(`Request failed with status ${response.status}:`, responseData);
          throw new Error(
            translateError(
              responseData.message ||
              responseData.error ||
              `Yêu cầu thất bại với mã trạng thái ${response.status}`
            )
          );
        }

        return responseData;
      } catch (error) {
        console.error(`Error in ${method} ${endpoint}:`, error);

        if (error.message.includes("Network request failed")) {
          throw new Error("Không thể kết nối đến máy chủ, vui lòng kiểm tra kết nối mạng");
        }

        if (retryCount < maxRetries &&
            (error.message.includes("token") || error.message.includes("Token"))) {
          console.log("Will retry request after error");
          retryCount++;
          continue;
        }

        throw error;
      }
    }
  },

  // Generic GET method with authentication
  async get(endpoint, options = {}) {
    return this.executeRequest('GET', endpoint, null, options);
  },

  // Generic POST method with authentication
  async post(endpoint, data, options = {}) {
    return this.executeRequest('POST', endpoint, data, options);
  },

  // Add other methods as needed
  async put(endpoint, data, options = {}) {
    return this.executeRequest('PUT', endpoint, data, options);
  },

  async delete(endpoint, options = {}) {
    return this.executeRequest('DELETE', endpoint, null, options);
  }
};

export default api;