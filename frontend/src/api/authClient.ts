import axios, { AxiosError } from 'axios';

const AUTH_BASE_URL = import.meta.env.VITE_AUTH_API_BASE_URL || (import.meta.env.PROD ? 'https://freelanceriq.onrender.com' : 'http://127.0.0.1:8000');

export const authClient = axios.create({
  baseURL: AUTH_BASE_URL,
  timeout: 90000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach Bearer token if saved in localStorage
authClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: extract error detail string
authClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ detail?: string | { msg: string }[] }>) => {
    let errorMessage = 'An unexpected error occurred.';

    if (error.response?.data) {
      const detail = error.response.data.detail;
      if (typeof detail === 'string') {
        errorMessage = detail;
      } else if (Array.isArray(detail) && detail.length > 0) {
        errorMessage = detail.map((err) => (typeof err === 'object' && err.msg ? err.msg : String(err))).join(', ');
      }
    } else if (error.message) {
      errorMessage = error.message;
    }

    return Promise.reject(new Error(errorMessage));
  }
);
