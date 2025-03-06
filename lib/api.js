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
      // Check if token is expired and refresh if needed
      const tokenExpired = await isTokenExpired();
      console.log("Is token expired?", tokenExpired);

      if (tokenExpired) {
        console.log("Refreshing token...");
        await refreshToken();
        console.log("Token refreshed successfully");
      }

      const token = await AsyncStorage.getItem("token");
      console.log("Token available:", !!token);

      return token ? { Authorization: `Bearer ${token}` } : {};
    } catch (error) {
      console.error("Error getting auth headers:", error);
      throw new Error(translateError("Error getting auth headers"));
    }
  },

  // Generic GET method with authentication
  async get(endpoint, options = {}) {
    const authHeaders = await this.getAuthHeaders();
    const url = `${this.baseURL}${endpoint}`;

    try {
      console.log(`Making GET request to: ${url}`);

      const response = await fetch(url, {
        method: "GET",
        headers: {
          ...this.defaultHeaders,
          ...authHeaders,
          ...options.headers,
        },
        ...options,
      });

      // Handle non-JSON responses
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
      console.error(`Error in GET ${endpoint}:`, error);
      throw error;
    }
  },

  // Generic POST method with authentication
  async post(endpoint, data, options = {}) {
    const authHeaders = await this.getAuthHeaders();
    const url = `${this.baseURL}${endpoint}`;

    try {
      console.log(`Making POST request to: ${url}`);
      console.log("With data:", data);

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

      // Handle non-JSON responses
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
