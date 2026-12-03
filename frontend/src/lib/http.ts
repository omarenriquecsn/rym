import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { ACCESS_TOKEN_STORAGE_KEY } from './token-storage';

const baseURL =
  typeof import.meta.env.VITE_API_BASE_URL === 'string'
    ? import.meta.env.VITE_API_BASE_URL
    : '';

/**
 * Cliente HTTP compartido con adjunto automático del JWT y manejo de 401.
 */
export const http = axios.create({
  baseURL: baseURL.length > 0 ? baseURL : undefined,
  headers: {
    'Content-Type': 'application/json',
  },
});

http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent('inventario_rym:auth:unauthorized'));
    }
    return Promise.reject(error);
  },
);
