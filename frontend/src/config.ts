import { Platform } from 'react-native';

const envApiUrl =
  typeof process !== 'undefined' && process.env?.VITE_API_URL
    ? String(process.env.VITE_API_URL).replace(/\/+$/, '')
    : '';

// Android Emulator maps host localhost to 10.0.2.2; iOS Simulator & local Web use localhost.
const HOST = envApiUrl
  ? envApiUrl.replace(/\/api\/?$/, '')
  : Platform.OS === 'android'
    ? 'http://10.0.2.2:5001'
    : 'http://localhost:5001';

const winHost =
  Platform.OS === 'web' && typeof globalThis !== 'undefined'
    ? (globalThis as any)?.location?.hostname || ''
    : '';

export const IS_REMOTE_STATIC_DEMO =
  Platform.OS === 'web' &&
  !envApiUrl &&
  Boolean(winHost) &&
  winHost !== 'localhost' &&
  winHost !== '127.0.0.1';

export const API_BASE = `${HOST}/api`;
export const SOCKET_URL = HOST;
