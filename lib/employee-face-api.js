import AsyncStorage from "@react-native-async-storage/async-storage";
import { BASE_URL } from "../environment/environment.Development.js";
import { translateError } from "./errorTranslation";
import { AUTH_KEYS, refreshToken, isTokenExpired } from "./auth";

// API instance for employee face operations
const employeeFaceApi = {
  baseURL: BASE_URL,
  defaultHeaders: {
    Accept: "application/json",
  },

  // Get authentication token, refresh if necessary
  async getAuthToken() {
    try {
      const tokenExpired = await isTokenExpired();
      
      if (tokenExpired) {
        await refreshToken();
      }
      
      return await AsyncStorage.getItem(AUTH_KEYS.ACCESS_TOKEN);
    } catch (error) {
      console.error("Error getting auth token:", error);
      throw error;
    }
  },

  // Generic POST method for form data
  async postFormData(endpoint, formData, options = {}) {
    try {
      const token = await this.getAuthToken();
      
      if (!token) {
        throw new Error("Không tìm thấy token xác thực");
      }

      const url = `${this.baseURL}${endpoint}`;
      console.log(`Making request to: ${url}`);
      
      const response = await fetch(url, {
        method: "POST",
        headers: {
          ...this.defaultHeaders,
          Authorization: `Bearer ${token}`,
          ...options.headers,
        },
        body: formData,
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

  // Generic GET method
  async get(endpoint, options = {}) {
    try {
      const token = await this.getAuthToken();
      
      if (!token) {
        throw new Error("Không tìm thấy token xác thực");
      }

      const url = `${this.baseURL}${endpoint}`;
      console.log(`Making GET request to: ${url}`);
      
      const response = await fetch(url, {
        method: "GET",
        headers: {
          ...this.defaultHeaders,
          Authorization: `Bearer ${token}`,
          ...options.headers,
        },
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
      console.error(`Error in GET ${endpoint}:`, error);
      throw error;
    }
  },

  // Generic PUT method
  async put(endpoint, data, options = {}) {
    try {
      const token = await this.getAuthToken();
      
      if (!token) {
        throw new Error("Không tìm thấy token xác thực");
      }

      const url = `${this.baseURL}${endpoint}`;
      console.log(`Making PUT request to: ${url}`);
      console.log("With data:", data);
      
      const response = await fetch(url, {
        method: "PUT",
        headers: {
          ...this.defaultHeaders,
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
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
      console.error(`Error in PUT ${endpoint}:`, error);
      throw error;
    }
  }
};

// Upload employee face images
export const uploadEmployeeFaces = async (employeeId, faceImages) => {
  try {
    // Create FormData to send files
    const formData = new FormData();
    
    // Add each image to the form data
    faceImages.forEach((image, index) => {
      // Extract file name and type from URI if possible
      const uriParts = image.uri.split('.');
      const fileType = uriParts[uriParts.length - 1];
      
      formData.append('FaceImages', {
        uri: image.uri,
        name: `face_${index}.${fileType}`, 
        type: `image/${fileType}`,
      });
    });

    console.log("Uploading face images for employee:", employeeId);
    console.log("Number of images:", faceImages.length);
    
    const response = await employeeFaceApi.postFormData(
      `/api/employee-faces/${employeeId}/upload`,
      formData
    );

    return response;
  } catch (error) {
    console.error("Error uploading employee faces:", error);
    throw error;
  }
};

// Get employee face images
export const getEmployeeFaces = async (employeeId) => {
  try {
    return await employeeFaceApi.get(`/api/employee-faces/${employeeId}`);
  } catch (error) {
    console.error("Error getting employee faces:", error);
    throw error;
  }
};

// Update face status
export const updateFaceStatus = async (faceId, status) => {
  try {
    return await employeeFaceApi.put(`/api/employee-faces/${faceId}/status`, {
      status: status
    });
  } catch (error) {
    console.error("Error updating face status:", error);
    throw error;
  }
};

// Get employee face registration status
export const getFaceRegistrationStatus = async (employeeId) => {
  try {
    return await employeeFaceApi.get(`/api/employee-faces/${employeeId}/status`);
  } catch (error) {
    console.error("Error getting face registration status:", error);
    throw error;
  }
};

// Get all employee faces with paging
export const getAllEmployeeFacesPaging = async ({
  pageNumber = 1,
  pageSize = 10,
  sortColumn = "CreatedDate",
  sortDescending = true,
  status = null,
  validFrom = null,
  validTo = null,
  employeeID = null
}) => {
  try {
    // Build query parameters
    const params = new URLSearchParams();
    params.append('pageNumber', pageNumber);
    params.append('pageSize', pageSize);
    params.append('sortColumn', sortColumn);
    params.append('sortDescending', sortDescending);
    
    if (status !== null) params.append('status', status);
    if (validFrom) params.append('validFrom', validFrom.toISOString());
    if (validTo) params.append('validTo', validTo.toISOString());
    if (employeeID) params.append('employeeID', employeeID);
    
    return await employeeFaceApi.get(`/api/EmployeeFace?${params.toString()}`);
  } catch (error) {
    console.error("Error getting all employee faces:", error);
    throw error;
  }
};

export default employeeFaceApi;
