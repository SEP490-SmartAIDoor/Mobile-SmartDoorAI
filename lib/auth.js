import AsyncStorage from "@react-native-async-storage/async-storage";
import { BASE_URL } from "../environment/environment.Development.js";
import { translateError } from "./errorTranslation";

export const AUTH_KEYS = {
  ACCESS_TOKEN: "token",
  REFRESH_TOKEN: "refreshToken",
  USER_DATA: "user",
  EXPIRATION: "tokenExpiration",
};

const tokenRefreshApi = {
  baseURL: BASE_URL,
  defaultHeaders: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },

  async post(endpoint, data) {
    const url = `${this.baseURL}${endpoint}`;
    console.log(`Direct token refresh request to ${url}`);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: this.defaultHeaders,
        body: JSON.stringify(data),
      });

      const responseData = await response.json();
      console.log(`Token refresh response status: ${response.status}`);

      if (!response.ok) {
        const errorMsg = responseData.message || `Token refresh failed with status ${response.status}`;
        console.error(errorMsg);
        throw new Error(errorMsg);
      }

      return responseData;
    } catch (error) {
      console.error(`Token refresh request failed:`, error);
      throw error;
    }
  }
};

const authApi = {
  baseURL: BASE_URL,
  defaultHeaders: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: 10000,

  async post(endpoint, data, options = {}) {
    const url = `${this.baseURL}${endpoint}`;

    try {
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

export const getTokens = async () => {
  try {
    const [accessToken, refreshToken] = await AsyncStorage.multiGet([
      AUTH_KEYS.ACCESS_TOKEN,
      AUTH_KEYS.REFRESH_TOKEN,
    ]);

    return {
      accessToken: accessToken[1],
      refreshToken: refreshToken[1]
    };
  } catch (error) {
    console.error("Error getting tokens:", error);
    return { accessToken: null, refreshToken: null };
  }
};

export const employeeLogin = async (email, code) => {
  try {
    console.log("Attempting employee login...");
    const response = await authApi.post("/api/auth/login/employee", {
      email,
      code,
    });

    console.log("Login response received", response.isSucceed);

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

      const employeeIdString = employeeID ? employeeID.toString() : "";

      // Log thông tin token để debug
      console.log("Tokens received:", {
        tokenExists: !!token,
        refreshTokenExists: !!refreshToken,
        expirationTime: expiration
      });

      const storageItems = [
        [AUTH_KEYS.ACCESS_TOKEN, token],
        [AUTH_KEYS.REFRESH_TOKEN, refreshToken],
        [
          AUTH_KEYS.USER_DATA,
          JSON.stringify({
            email: userEmail,
            name: employeeName,
            employeeId: employeeIdString,
            role: role,
          }),
        ]
      ];
      if (expiration) {
        storageItems.push([
          AUTH_KEYS.EXPIRATION,
          new Date(expiration).toISOString()
        ]);
      }

      await AsyncStorage.multiSet(storageItems);
      console.log("Login data saved to storage successfully");

      await AsyncStorage.setItem('savedCredentials', JSON.stringify({
        email: email,
        code: code
      }));

      const storedToken = await AsyncStorage.getItem(AUTH_KEYS.ACCESS_TOKEN);
      const storedRefresh = await AsyncStorage.getItem(AUTH_KEYS.REFRESH_TOKEN);
      const storedExp = await AsyncStorage.getItem(AUTH_KEYS.EXPIRATION);

      console.log("Verification of stored tokens:", {
        accessTokenStored: !!storedToken,
        refreshTokenStored: !!storedRefresh,
        expirationStored: !!storedExp,
        accessTokenLength: storedToken ? storedToken.length : 0,
        refreshTokenLength: storedRefresh ? storedRefresh.length : 0
      });

      return {
        isSucceed: true,
        token,
        refreshToken,
        email: userEmail,
        employeeName,
        employeeID: employeeIdString,
        expiration,
        role,
        message: message || "Đăng nhập thành công!",
      };
    }

    throw new Error(response.message || "Nhân viên đăng nhập thất bại");
  } catch (error) {
    console.error("Lỗi đăng nhập chi tiết:", error);
    throw error;
  }
};

export const refreshToken = async () => {
  try {
    console.log("Starting token refresh process...");
    const { accessToken, refreshToken: refreshTokenValue } = await getTokens();

    if (!accessToken || !refreshTokenValue) {
      console.error("Missing tokens for refresh:", { accessToken: !!accessToken, refreshToken: !!refreshTokenValue });
      throw new Error("Không tìm thấy token");
    }

    console.log("Sending refresh token request...");
    console.log("Access Token for refresh (first 10 chars):", accessToken.substring(0, 10));
    console.log("Refresh Token for refresh (first 10 chars):", refreshTokenValue.substring(0, 10));

    const response = await tokenRefreshApi.post("/api/auth/token", {
      accessToken: accessToken,
      refreshToken: refreshTokenValue,
    });

    if (response.isSucceed) {
      console.log("Token refresh successful, storing new tokens");
      await AsyncStorage.multiSet([
        [AUTH_KEYS.ACCESS_TOKEN, response.token],
        [AUTH_KEYS.REFRESH_TOKEN, response.refreshToken],
        [AUTH_KEYS.EXPIRATION, response.expiration ? new Date(response.expiration).toISOString() : ""],
      ]);

      return response;
    } else {
      console.error("Token refresh failed with response:", response);
      throw new Error(response.message || "Làm mới token thất bại");
    }
  } catch (error) {
    console.error("Token refresh critical error:", error);
    throw error;
  }
};

export const isTokenExpired = async () => {
  try {
    const expiration = await AsyncStorage.getItem(AUTH_KEYS.EXPIRATION);
    const token = await AsyncStorage.getItem(AUTH_KEYS.ACCESS_TOKEN);

    if (!token) {
      console.warn("No token found when checking expiration");
      return true;
    }

    if (!expiration) {
      console.warn("No expiration time found for token");
      return false;
    }

    const expirationDate = new Date(expiration);
    const now = new Date();

    const bufferTime = 30 * 1000;
    const isExpired = now.getTime() > expirationDate.getTime() - bufferTime;

    console.log(`Token expiration check: expires at ${expirationDate.toISOString()}, now is ${now.toISOString()}, isExpired: ${isExpired}`);

    return isExpired;
  } catch (error) {
    console.error("Error checking token expiration:", error);
    return false;
  }
};

export const getCurrentUser = async () => {
  try {
    const userStr = await AsyncStorage.getItem("user");
    return userStr ? JSON.parse(userStr) : null;
  } catch (error) {
    console.error("Error getting current user:", error);
    return null;
  }
};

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