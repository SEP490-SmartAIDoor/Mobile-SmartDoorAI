import AsyncStorage from "@react-native-async-storage/async-storage";
import { BASE_URL } from "../environment/environment.Development.js";
import { translateError } from "./errorTranslation";
import { AUTH_KEYS, refreshToken, isTokenExpired } from "./auth";
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system';

// Function to resize image to ensure it's under 1MB
const resizeImageUnder1MB = async (imageUri) => {
  try {
    // First check the file size
    const fileInfo = await FileSystem.getInfoAsync(imageUri, { size: true });
    const fileSizeInMB = fileInfo.size / (1024 * 1024);
    
    console.log(`Original image size: ${fileSizeInMB.toFixed(2)} MB`);
    
    // If already under 1MB, return the original
    if (fileSizeInMB < 1) {
      return { uri: imageUri };
    }
    
    // Start with moderate compression
    let quality = 0.7;
    // If file is very large, use more aggressive compression
    if (fileSizeInMB > 3) quality = 0.5;
    if (fileSizeInMB > 5) quality = 0.4;
    
    // Calculate resize dimensions based on file size
    let resizeFactor = 1;
    if (fileSizeInMB > 2) resizeFactor = 0.7;
    if (fileSizeInMB > 4) resizeFactor = 0.5;
    if (fileSizeInMB > 8) resizeFactor = 0.3;
    
    // Manipulate the image to resize and compress
    let result = await ImageManipulator.manipulateAsync(
      imageUri,
      [{ resize: { width: 1200 * resizeFactor } }],
      { compress: quality, format: ImageManipulator.SaveFormat.JPEG }
    );
    
    // Check if we need another round of compression
    let resultInfo = await FileSystem.getInfoAsync(result.uri, { size: true });
    let newSizeInMB = resultInfo.size / (1024 * 1024);
    console.log(`After first resize: ${newSizeInMB.toFixed(2)} MB`);
    
    // If still over 1MB, compress further
    if (newSizeInMB > 1) {
      result = await ImageManipulator.manipulateAsync(
        result.uri,
        [], // No resize this time, just compression
        { compress: 0.7 * (1 / newSizeInMB), format: ImageManipulator.SaveFormat.JPEG }
      );
      
      resultInfo = await FileSystem.getInfoAsync(result.uri, { size: true });
      console.log(`After second compression: ${resultInfo.size / (1024 * 1024).toFixed(2)} MB`);
    }
    
    return result;
  } catch (error) {
    console.error('Error resizing image:', error);
    return { uri: imageUri }; // Return original if resize fails
  }
};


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
  
      // Debug the content-type
      const contentType = response.headers.get('content-type');
      console.log(`Response content-type: ${contentType}, status: ${response.status}`);
      
      // Get the response as text first
      const responseText = await response.text();
      
      // Log first 100 characters to see what's being returned
      console.log(`Response starts with: ${responseText.substring(0, 100)}`);
      
      // Check if it looks like HTML
      if (responseText.trim().startsWith('<')) {
        console.log("Server returned HTML instead of JSON");
        throw new Error("Server trả về HTML thay vì JSON. Vui lòng kiểm tra kết nối và đăng nhập lại.");
      }
      
      // Try to parse as JSON
      let responseData;
      try {
        responseData = JSON.parse(responseText);
      } catch (parseError) {
        console.error("Failed to parse response as JSON:", parseError);
        throw new Error("Định dạng phản hồi không hợp lệ");
      }
  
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
  },
};

// Update this function to upload images one by one
export const uploadEmployeeFaces = async (employeeId, faceImages) => {
  try {
    console.log(`Uploading ${faceImages.length} images one by one`);
    
    const allResults = [];
    
    // Upload each image in a separate request
    for (let i = 0; i < faceImages.length; i++) {
      const image = faceImages[i];
      
      // Create FormData for a single image
      const formData = new FormData();
      
      // Extract file name and type
      const uriParts = image.uri.split('.');
      const fileType = uriParts[uriParts.length - 1];
      
      formData.append('FaceImages', {
        uri: image.uri,
        name: `face_${i}.${fileType}`, 
        type: `image/${fileType}`,
      });

      console.log(`Uploading image ${i+1}/${faceImages.length} for employee: ${employeeId}`);
      
      try {
        // Upload just this one image
        const response = await employeeFaceApi.postFormData(
          `/api/employee-faces/${employeeId}/upload`,
          formData
        );
        
        console.log(`Successfully uploaded image ${i+1}`);
        
        // Collect results
        if (response.data && response.data.length > 0) {
          allResults.push(...response.data);
        }
      } catch (error) {
        console.error(`Error uploading image ${i+1}:`, error);
        // Continue with next image instead of failing completely
      }
    }
    
    if (allResults.length === 0) {
      throw new Error("Không thể tải lên bất kỳ ảnh nào. Vui lòng thử lại.");
    }
    
    // Return a combined result
    return {
      success: true,
      message: `Successfully uploaded ${allResults.length} employee face(s)`,
      data: allResults,
      errors: []
    };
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
      status: status,
    });
  } catch (error) {
    console.error("Error updating face status:", error);
    throw error;
  }
};

// Get employee face registration status
export const getFaceRegistrationStatus = async (employeeId) => {
  try {
    return await employeeFaceApi.get(
      `/api/employee-faces/${employeeId}/status`
    );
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
  employeeID = null,
}) => {
  try {
    // Build query parameters
    const params = new URLSearchParams();
    params.append("pageNumber", pageNumber);
    params.append("pageSize", pageSize);
    params.append("sortColumn", sortColumn);
    params.append("sortDescending", sortDescending);

    if (status !== null) params.append("status", status);
    if (validFrom) params.append("validFrom", validFrom.toISOString());
    if (validTo) params.append("validTo", validTo.toISOString());
    if (employeeID) params.append("employeeID", employeeID);

    return await employeeFaceApi.get(`/api/EmployeeFace?${params.toString()}`);
  } catch (error) {
    console.error("Error getting all employee faces:", error);
    throw error;
  }
};

export default employeeFaceApi;
