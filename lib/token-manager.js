import AsyncStorage from "@react-native-async-storage/async-storage";
import { AUTH_KEYS, refreshToken, isTokenExpired } from "./auth";

export const TokenManager = {
  async ensureValidToken() {
    try {
      const hasToken = await AsyncStorage.getItem(AUTH_KEYS.ACCESS_TOKEN);
      if (!hasToken) return false;

      const tokenExpired = await isTokenExpired();
      if (tokenExpired) {
        console.log("Token expired, refreshing...");
        try {
          await refreshToken();
          return true;
        } catch (error) {
          console.error("Error refreshing token:", error);
          return false;
        }
      }

      return true;
    } catch (error) {
      console.error("Error ensuring valid token:", error);
      return false;
    }
  },

  startTokenRefreshInterval() {
    const intervalId = setInterval(async () => {
      try {
        const isLoggedIn = await AsyncStorage.getItem(AUTH_KEYS.ACCESS_TOKEN);
        if (isLoggedIn) {
          const needsRefresh = await isTokenExpired();
          if (needsRefresh) {
            console.log("Background token refresh triggered");
            try {
              await refreshToken();
              console.log("Token refreshed successfully in background");
            } catch (error) {
              console.error("Background token refresh failed:", error);
            }
          }
        } else {
          this.stopTokenRefreshInterval(intervalId);
        }
      } catch (error) {
        console.error("Error in token refresh interval:", error);
      }
    }, 30000);

    return intervalId;
  },

  stopTokenRefreshInterval(intervalId) {
    if (intervalId) {
      clearInterval(intervalId);
    }
  }
};

export default TokenManager;