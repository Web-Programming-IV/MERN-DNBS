import axios from 'axios';

export const TOKEN_KEY = 'dnbs_token';
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || API_BASE_URL.replace(/\/api\/?$/, '') || 'http://localhost:5000';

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
