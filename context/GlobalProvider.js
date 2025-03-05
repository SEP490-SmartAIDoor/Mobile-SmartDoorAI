import React, { createContext, useContext, useEffect, useState } from "react";
import { router } from "expo-router";
import { Alert } from "react-native";
import { getCurrentUser, checkAuthStatus, logoutUser } from "../lib/auth";
import signalRService from "../app/services/signalRService";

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

const GlobalProvider = ({ children }) => {
  const [isLogged, setIsLogged] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [signalRConnected, setSignalRConnected] = useState(false);
  const [accessLogs, setAccessLogs] = useState([]);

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
        console.log("New access log received:", newLog);
        console.log("user:", user);
        console.log("newLog:", newLog);
        // So sánh employeeID từ server và user.employeeId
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

  const handleLogout = () => {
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
          onPress: async () => {
            setLoading(true);
            try {
              console.log("Đang đăng xuất người dùng...");

              // Disconnect SignalR before logout
              if (signalRConnected) {
                await signalRService.stopConnection();
                setSignalRConnected(false);
              }

              await logoutUser();
              console.log("Đăng xuất thành công");

              // Reset state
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
          },
        },
      ],
      { cancelable: true }
    );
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
