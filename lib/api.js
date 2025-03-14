import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  BASE_URL,
  TIMEOUT_CONFIG,
} from "../environment/environment.Development.js";
import { refreshToken, isTokenExpired } from "./auth";
import { translateError } from "./errorTranslation";

// API instance for backend requests
const api = {
  baseURL: BASE_URL,
  defaultHeaders: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: TIMEOUT_CONFIG.apiTimeout,

  // Add authentication token to headers
  async getAuthHeaders() {
    try {
      const token = await AsyncStorage.getItem("token");

      // Kiểm tra token có tồn tại không
      if (!token) {
        console.log("No token found in storage");
        return {};
      }

      // Kiểm tra token đã hết hạn chưa
      const tokenExpired = await isTokenExpired();
      if (tokenExpired) {
        try {
          await refreshToken();
          const newToken = await AsyncStorage.getItem("token");
          if (!newToken) {
            throw new Error("Token refresh did not provide new token");
          }
          return { Authorization: `Bearer ${newToken}` };
        } catch (error) {
          console.error("Token refresh failed:", error);
          await logoutUser();
          throw new Error("Phiên đăng nhập hết hạn, vui lòng đăng nhập lại");
        }
      }

      return token ? { Authorization: `Bearer ${token}` } : {};
    } catch (error) {
      console.error("Error getting auth headers:", error);
      throw new Error("Lỗi xác thực, vui lòng đăng nhập lại");
    }
  },

  // Generic GET method with authentication
  async get(endpoint, options = {}) {
    let retryCount = 0;
    const maxRetries = 1;

    while (retryCount <= maxRetries) {
      try {
        const authHeaders = await this.getAuthHeaders();
        const url = `${this.baseURL}${endpoint}`;

        const response = await fetch(url, {
          method: "GET",
          headers: {
            ...this.defaultHeaders,
            ...authHeaders,
            ...options.headers,
          },
          ...options,
        });

        if (response.status === 403) {
          if (retryCount < maxRetries) {
            await refreshToken();
            retryCount++;
            continue;
          } else {
            throw new Error("Không có quyền truy cập tài nguyên này");
          }
        }

        // Xử lý các loại phản hồi
        const contentType = response.headers.get("content-type");
        let responseData;

        if (contentType && contentType.includes("application/json")) {
          responseData = await response.json();
        } else {
          responseData = { data: await response.text() };
        }

        if (!response.ok) {
          throw new Error(
            responseData.message ||
              responseData.error ||
              `Yêu cầu thất bại với mã trạng thái ${response.status}`
          );
        }

        return responseData;
      } catch (error) {
        if (retryCount >= maxRetries) {
          console.error(`Error in GET ${endpoint}:`, error);
          throw error;
        }
        retryCount++;
      }
    }
  },

  // Generic POST method with authentication
  async post(endpoint, data, options = {}) {
    const authHeaders = await this.getAuthHeaders();
    const url = `${this.baseURL}${endpoint}`;

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          ...this.defaultHeaders,
          ...authHeaders,
          ...options.headers,
        },
        body: JSON.stringify(data),
        ...options,
      });

      const contentType = response.headers.get("content-type");
      let responseData;

      if (contentType && contentType.includes("application/json")) {
        responseData = await response.json();
      } else {
        responseData = { data: await response.text() };
      }

      if (!response.ok) {
        throw new Error(
          translateError(
            responseData.message ||
              responseData.error ||
              `Request failed with status ${response.status}`
          )
        );
      }

      return responseData;
    } catch (error) {
      console.error(`Error in POST ${endpoint}:`, error);
      throw error;
    }
  },
};

export default api;
