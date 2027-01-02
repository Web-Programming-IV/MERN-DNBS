import axios from 'axios';

export const TOKEN_KEY = 'dnbs_token';

function normalizeBaseUrl(raw) {
  return String(raw || '').trim().replace(/\/+$/, '');
}

const rawApiUrl = normalizeBaseUrl(import.meta.env.VITE_API_URL);
const rawSocketUrl = normalizeBaseUrl(import.meta.env.VITE_SOCKET_URL);

// Never silently hardcode localhost in production builds if VITE_API_URL is omitted.
if (!import.meta.env.DEV && !rawApiUrl) {
  console.warn(
    '[DNBS] VITE_API_URL is not configured for this production build. Falling back to relative "/api" path.'
  );
}

export const API_BASE_URL = rawApiUrl || (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api');
export const SOCKET_URL =
  rawSocketUrl ||
  (API_BASE_URL.startsWith('http')
    ? API_BASE_URL.replace(/\/api\/?$/, '')
    : typeof window !== 'undefined'
      ? window.location.origin
      : '');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractApiError(error, fallback = 'Unable to connect to the notice board server. Ensure the backend is running.') {
  if (error?.response?.data) {
    return {
      status: error.response.status,
      message: error.response.data.message || fallback,
      code: error.response.data.code || 'API_ERROR',
      errors: error.response.data.errors || null,
    };
  }
  if (error?.code === 'ECONNABORTED') {
    return { status: 0, message: 'Request timed out. Please try again.', code: 'TIMEOUT', errors: null };
  }
  return { status: 0, message: fallback, code: 'NETWORK_ERROR', errors: null };
}

export default api;
