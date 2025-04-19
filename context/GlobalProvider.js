import React, { createContext, useContext, useEffect, useState } from "react";
import { router } from "expo-router";
import { Alert } from "react-native";
import { getCurrentUser, checkAuthStatus, logoutUser } from "../lib/auth";
import signalRService from "../app/services/signalRService";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { TokenManager } from "../lib/token-manager";
import { employeeLogin } from "../lib/auth";

const GlobalContext = createContext({
  user: null,
  setUser: () => {},
  isLogged: false,
  setIsLogged: () => {},
  loading: false,
  logout: () => {},
  signalRConnected: false,
  accessLogs: [],
});

export const useGlobalContext = () => useContext(GlobalContext);

export const GlobalProvider = ({ children }) => {
  const [isLogged, setIsLogged] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [signalRConnected, setSignalRConnected] = useState(false);
  const [accessLogs, setAccessLogs] = useState([]);
  const [tokenRefreshIntervalId, setTokenRefreshIntervalId] = useState(null);
  const [autoLoginInProgress, setAutoLoginInProgress] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  // Initialize SignalR connection when user is logged in
  useEffect(() => {
    let isMounted = true;

    const initializeSignalR = async () => {
      if (isLogged && !signalRConnected) {
        try {
          const connected = await signalRService.startConnection();
          if (isMounted) {
            setSignalRConnected(connected);
            console.log("SignalR connection status:", connected);
          }
        } catch (error) {
          console.error("Error initializing SignalR:", error);
        }
      }
    };

    initializeSignalR();

    return () => {
      isMounted = false;
    };
  }, [isLogged, signalRConnected]);

  // Set up SignalR event listeners
  useEffect(() => {
    if (signalRConnected) {
      const handleAccessLog = (newLog) => {
        if (user && newLog.employeeID === user.employeeId) {
          setAccessLogs((prevLogs) => [newLog, ...prevLogs]);
        }
      };

      signalRService.addListener("ReceiveAccessLog", handleAccessLog);

      return () => {
        signalRService.removeListener("ReceiveAccessLog", handleAccessLog);
      };
    }
  }, [signalRConnected, user]);

  useEffect(() => {
    if (isLogged && !tokenRefreshIntervalId) {
      console.log("Starting token refresh interval");
      const intervalId = TokenManager.startTokenRefreshInterval();
      setTokenRefreshIntervalId(intervalId);
    }

    return () => {
      if (tokenRefreshIntervalId) {
        console.log("Stopping token refresh interval");
        TokenManager.stopTokenRefreshInterval(tokenRefreshIntervalId);
        setTokenRefreshIntervalId(null);
      }
    };
  }, [isLogged]);

  const checkAuth = async () => {
    setLoading(true);
    try {
      // Check if we have a valid session
      const isAuthenticated = await checkAuthStatus();

      if (isAuthenticated) {
        const userData = await getCurrentUser();
        setUser(userData);
        setIsLogged(true);
      } else {
        setUser(null);
        setIsLogged(false);
      }
    } catch (error) {
      console.error("Error checking auth:", error);
      setUser(null);
      setIsLogged(false);
    } finally {
      setLoading(false);
    }
  };

  const attemptAutoRelogin = async () => {
    if (autoLoginInProgress) return;

    setAutoLoginInProgress(true);
    setLoading(true);

    try {
      const savedCredentials = await AsyncStorage.getItem('savedCredentials');
      if (savedCredentials) {
        const { email, code } = JSON.parse(savedCredentials);

        console.log("Auto re-login using saved credentials");
        await logoutUser();

        const result = await employeeLogin(email, code);
        setUser({
          email: result.email,
          name: result.employeeName,
          id: result.employeeID,
          role: result.role,
          accessToken: result.token,
        });
        setIsLogged(true);

        console.log("Auto re-login successful");
      } else {
        console.warn("No saved credentials found for auto re-login");
        handleLogout(true);
      }
    } catch (error) {
      console.error("Auto re-login failed:", error);
      handleLogout(true);
    } finally {
      setAutoLoginInProgress(false);
      setLoading(false);
    }
  };

  const handleLogout = (silent = false) => {
    if (silent) {
      performLogout();
      return;
    }

    // Add confirmation dialog
    Alert.alert(
      "Xác nhận đăng xuất",
      "Bạn có chắc chắn muốn đăng xuất không?",
      [
        {
          text: "Hủy",
          style: "cancel",
        },
        {
          text: "Đăng xuất",
          style: "destructive",
          onPress: performLogout
        },
      ],
      { cancelable: true }
    );
  };

  const performLogout = async () => {
    setLoading(true);
    try {
      console.log("Đang đăng xuất người dùng...");

      if (tokenRefreshIntervalId) {
        TokenManager.stopTokenRefreshInterval(tokenRefreshIntervalId);
        setTokenRefreshIntervalId(null);
      }

      if (signalRConnected) {
        await signalRService.stopConnection();
        setSignalRConnected(false);
      }

      await logoutUser();
      console.log("Đăng xuất thành công");

      setUser(null);
      setIsLogged(false);
      setAccessLogs([]);
      router.replace("/");
    } catch (error) {
      console.error("Lỗi trong quá trình đăng xuất:", error);
      Alert.alert(
        "Lỗi đăng xuất",
        "Không thể đăng xuất. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <GlobalContext.Provider
      value={{
        isLogged,
        setIsLogged,
        user,
        setUser,
        loading,
        setLoading,
        logout: handleLogout,
        signalRConnected,
        accessLogs,
      }}
    >
      {children}
    </GlobalContext.Provider>
  );
};

export default GlobalProvider;
