import { Platform } from 'react-native';

// Use environment variable from EAS build when available
const ENV = process.env.EXPO_PUBLIC_ENV || 'development';

// Define environment-specific configuration
const ENV_CONFIG = {
  development: {
    apiUrl: Platform.OS === 'android' ? "http://10.0.2.2:5227" : "http://192.168.1.5:5227"
  },
  preview: {
    apiUrl: "https://smartaidoor.pro.vn"
  },
  production: {
    apiUrl: "https://smartaidoor.pro.vn"
  }
};

// Select the appropriate config based on environment
const SELECTED_ENV = ENV_CONFIG[ENV] || ENV_CONFIG.development;

// Export configurations
export const BASE_URL = SELECTED_ENV.apiUrl;

export const APP_ENV = {
  development: ENV === 'development',
  staging: ENV === 'staging',
  production: ENV === 'production' || ENV === 'preview',
};

// Timeout configurations
export const TIMEOUT_CONFIG = {
  apiTimeout: 10000, // 10 seconds
  refreshTokenTimeout: 5000, // 5 seconds
};

// App versioning
export const APP_VERSION = '1.0.0';