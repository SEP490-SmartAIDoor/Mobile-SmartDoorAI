import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  BASE_URL,
  TIMEOUT_CONFIG,
} from "../../environment/environment.Development";

// Utility function to handle fetch with timeout
const fetchWithTimeout = async (url, options) => {
  const controller = new AbortController();
  const { signal } = controller;

  const timeout = setTimeout(() => {
    controller.abort();
  }, TIMEOUT_CONFIG.apiTimeout);

  try {
    const response = await fetch(url, { ...options, signal });
    clearTimeout(timeout);
    return response;
  } catch (error) {
    clearTimeout(timeout);
    throw error;
  }
};

// Get access logs for the current employee
// Bỏ qua tham số fromDate, toDate, accessType => server không filter
export const getEmployeeAccessLogs = async (
  pageNumber = 1,
  pageSize = 10,
  sortBy = "",
  sortDirection = "desc",
  searchTerm = ""
) => {
  try {
    const token = await AsyncStorage.getItem("token");
    if (!token) {
      throw new Error("Authentication token not found");
    }

    const url = new URL(`${BASE_URL}/api/access-logs/employee`);
    url.searchParams.append("pageNumber", pageNumber);
    url.searchParams.append("pageSize", pageSize);

    if (sortBy) {
      url.searchParams.append("sortBy", sortBy);
      url.searchParams.append("sortDirection", sortDirection);
    }

    // Nếu backend hỗ trợ searchTerm thì append, còn không thì bỏ
    if (searchTerm) {
      url.searchParams.append("searchTerm", searchTerm);
    }

    // Lúc này KHÔNG append accessType, fromDate, toDate => server không filter

    const response = await fetchWithTimeout(url.toString(), {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || "Failed to fetch access logs");
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching access logs:", error);
    throw error;
  }
};

// Get access log details
export const getAccessLogDetails = async (accessLogId) => {
  try {
    const token = await AsyncStorage.getItem("token");
    if (!token) {
      throw new Error("Authentication token not found");
    }

    const response = await fetchWithTimeout(
      `${BASE_URL}/api/access-logs/${accessLogId}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(
        errorData.message || "Failed to fetch access log details"
      );
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching access log details:", error);
    throw error;
  }
};
