import axios, { AxiosError } from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '' : 'http://127.0.0.1:5000');

export const apiClient = axios.create({
  baseURL,
  timeout: 120000, // 120 seconds timeout as specified
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach Bearer token fallback if present
apiClient.interceptors.request.use((config) => {
  if (!baseURL) throw new Error('Cloud analysis is not configured yet.');
  const token = localStorage.getItem('access_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: handle 401 unauthorized & error extraction
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ error?: string; message?: string }>) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/signup') {
        localStorage.removeItem('access_token');
        window.location.href = '/login';
      }
    }

    let errorMessage = baseURL ? 'An unexpected network error occurred.' : 'Cloud analysis is not configured yet.';

    if (error.response?.data) {
      if (typeof error.response.data.error === 'string') {
        errorMessage = error.response.data.error;
      } else if (typeof error.response.data.message === 'string') {
        errorMessage = error.response.data.message;
      }
    } else if (error.message) {
      errorMessage = error.message;
    }

    return Promise.reject(new Error(errorMessage));
  }
);
