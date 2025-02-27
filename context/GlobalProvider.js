import React, { createContext, useContext, useEffect, useState } from "react";
import { router } from "expo-router";
import { Alert } from "react-native";
import { getCurrentUser, checkAuthStatus, logoutUser } from "../lib/auth";

const GlobalContext = createContext({
  user: null,
  setUser: () => {},
  isLogged: false,
  setIsLogged: () => {},
  loading: false,
  logout: () => {},
});

export const useGlobalContext = () => useContext(GlobalContext);

const GlobalProvider = ({ children }) => {
  const [isLogged, setIsLogged] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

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
      "Logout Confirmation",
      "Are you sure you want to log out?",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            setLoading(true);
            try {
              console.log("Logging out user...");
              await logoutUser();
              console.log("Logout successful");
              
              // Reset state
              setUser(null);
              setIsLogged(false);
              router.replace("/");
            } catch (error) {
              console.error("Error during logout:", error);
              Alert.alert("Logout Error", "Failed to log out. Please try again.");
            } finally {
              setLoading(false);
            }
          }
        }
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
        logout: handleLogout,
      }}
    >
      {children}
    </GlobalContext.Provider>
  );
};

export default GlobalProvider;