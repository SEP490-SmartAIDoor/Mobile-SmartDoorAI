import { Platform } from 'react-native';

export const BASE_URL = __DEV__ && Platform.OS === 'android'
  ? "http://10.0.2.2:5227"  // Cho emulator Android
  : "http://192.168.1.5:5227"; // Cho thiết bị thật

export const APP_ENV = {
  development: process.env.NODE_ENV === 'development',
  staging: process.env.NODE_ENV === 'staging',
};

// Timeout configurations
export const TIMEOUT_CONFIG = {
  apiTimeout: 10000, // 10 seconds
  refreshTokenTimeout: 5000, // 5 seconds
};

// App versioning
export const APP_VERSION = '1.0.0';