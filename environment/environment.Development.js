import { Platform } from 'react-native';

export const BASE_URL = __DEV__ && Platform.OS === 'android'
  ? "https://2236-42-115-136-19.ngrok-free.app"  // Cho emulator Android
  : "https://2236-42-115-136-19.ngrok-free.app"; // Cho thiết bị thật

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