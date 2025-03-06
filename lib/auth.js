import AsyncStorage from "@react-native-async-storage/async-storage";
import { BASE_URL } from "../environment/environment.Development.js";
import { translateError } from "./errorTranslation";

// Authentication storage keys
export const AUTH_KEYS = {
  ACCESS_TOKEN: "token",
  REFRESH_TOKEN: "refreshToken",
  USER_DATA: "user",
  EXPIRATION: "tokenExpiration",
};

// API instance for authentication
const authApi = {
  baseURL: BASE_URL,
  defaultHeaders: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: 10000,

  // Generic POST method
  async post(endpoint, data, options = {}) {
    const url = `${this.baseURL}${endpoint}`;

    try {
      console.log(`Making request to: ${url}`);
      console.log("With data:", data);

      const response = await fetch(url, {
        method: "POST",
        headers: {
          ...this.defaultHeaders,
          ...options.headers,
        },
        body: JSON.stringify(data),
        ...options,
      });

      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(
          translateError(responseData.message) || "Yêu cầu thất bại"
        );
      }

      return responseData;
    } catch (error) {
      console.error(`Error in POST ${endpoint}:`, error);
      throw error;
    }
  },
};

// Employee Login
export const employeeLogin = async (email, code) => {
  try {
    console.log("Making request to:", `${BASE_URL}/api/auth/login/employee`);
    console.log("With data:", { email, code });

    const response = await authApi.post("/api/auth/login/employee", {
      email,
      code,
    });

    console.log("Full response data:", response);

    if (response.isSucceed) {
      const {
        token,
        refreshToken,
        email: userEmail,
        employeeName,
        employeeID,
        expiration,
        role,
        message,
      } = response;

      await AsyncStorage.multiSet([
        [AUTH_KEYS.ACCESS_TOKEN, token],
        [AUTH_KEYS.REFRESH_TOKEN, refreshToken],
        [
          AUTH_KEYS.USER_DATA,
          JSON.stringify({
            email: userEmail,
            name: employeeName,
            employeeId: employeeID,
            role: role,
          }),
        ],
        [
          AUTH_KEYS.EXPIRATION,
          expiration ? new Date(expiration).toISOString() : "",
        ],
      ]);

      return {
        isSucceed: true,
        token,
        refreshToken,
        email: userEmail,
        employeeName,
        employeeID,
        expiration,
        role,
        message: message || "Đăng nhập thành công!",
      };
    }

    throw new Error(
      translateError(response.message) || "Nhân viên đăng nhập thất bại"
    );
  } catch (error) {
    console.error("Lỗi đăng nhập chi tiết:", error);
    throw error;
  }
};

// Refresh token
export const refreshToken = async () => {
  try {
    const accessToken = await AsyncStorage.getItem(AUTH_KEYS.ACCESS_TOKEN);
    const refreshTokenValue = await AsyncStorage.getItem(
      AUTH_KEYS.REFRESH_TOKEN
    );

    if (!accessToken || !refreshTokenValue) {
      throw new Error(translateError("No stored tokens found"));
    }

    const response = await authApi.post("/api/auth/token", {
      accessToken: accessToken,
      refreshToken: refreshTokenValue,
    });

    if (response.isSucceed) {
      // Update stored tokens
      await AsyncStorage.multiSet([
        [AUTH_KEYS.ACCESS_TOKEN, response.token],
        [AUTH_KEYS.REFRESH_TOKEN, response.refreshToken],
        [
          AUTH_KEYS.EXPIRATION,
          response.expiration
            ? new Date(response.expiration).toISOString()
            : "",
        ],
      ]);

      return response;
    }

    throw new Error(
      translateError(response.message) || "Làm mới token thất bại"
    );
  } catch (error) {
    console.error("Token refresh error:", error);
    // If refresh fails, force logout
    await logoutUser();
    throw error;
  }
};

// Check if token is expired
export const isTokenExpired = async () => {
  try {
    const expiration = await AsyncStorage.getItem(AUTH_KEYS.EXPIRATION);

    if (!expiration) return true;

    const expirationDate = new Date(expiration);
    const now = new Date();

    // Add a buffer to handle time differences
    const bufferTime = 30 * 1000;
    return now.getTime() > expirationDate.getTime() - bufferTime;
  } catch (error) {
    console.error("Error checking token expiration:", error);
    return true; // Assume expired on error
  }
};

// Get Current User
export const getCurrentUser = async () => {
  try {
    const userStr = await AsyncStorage.getItem("user");
    return userStr ? JSON.parse(userStr) : null;
  } catch (error) {
    console.error("Error getting current user:", error);
    return null;
  }
};

// Check authentication status
export const checkAuthStatus = async () => {
  try {
    const hasToken = await AsyncStorage.getItem(AUTH_KEYS.ACCESS_TOKEN);

    if (!hasToken) return false;

    const tokenExpired = await isTokenExpired();

    if (tokenExpired) {
      // Try to refresh token
      try {
        await refreshToken();
      } catch (error) {
        console.log("Token refresh failed during auth check");
        return false;
      }
    }

    return true;
  } catch (error) {
    console.error("Error checking auth status:", error);
    return false;
  }
};

// Logout function
export const logoutUser = async () => {
  try {
    await AsyncStorage.multiRemove([
      "token",
      "refreshToken",
      "user",
      "tokenExpiration",
    ]);
  } catch (error) {
    console.error("Error during logout:", error);
    throw new Error(
      translateError("Error during logout") || "Lỗi trong quá trình đăng xuất"
    );
  }
};

export default authApi;
