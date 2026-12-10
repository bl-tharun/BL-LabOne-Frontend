import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { env } from '@/config/env';
import type { ApiError, FieldError } from '@/types/auth';

export const TOKEN_STORAGE_KEY = 'labone-token';
export const EXPIRES_STORAGE_KEY = 'labone-expires-at';
export const REFRESH_STORAGE_KEY = 'labone-refresh-token';

let onUnauthorizedHandler: (() => void) | null = null;

export function getAccessToken(): string | null {
  return sessionStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getRefreshToken(): string | null {
  return sessionStorage.getItem(REFRESH_STORAGE_KEY);
}

export function getStoredExpiresAt(): string | null {
  return sessionStorage.getItem(EXPIRES_STORAGE_KEY);
}

export function setAccessSession(token: string, expiresAt: string, refreshToken?: string): void {
  sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  sessionStorage.setItem(EXPIRES_STORAGE_KEY, expiresAt);
  if (refreshToken) sessionStorage.setItem(REFRESH_STORAGE_KEY, refreshToken);
}

export function clearStoredSession(): void {
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(EXPIRES_STORAGE_KEY);
  sessionStorage.removeItem(REFRESH_STORAGE_KEY);
}

export function setOnUnauthorized(handler: (() => void) | null): void {
  onUnauthorizedHandler = handler;
}

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ title?: string; detail?: string; errors?: FieldError[] }>) => {
    const status = error.response?.status ?? 0;

    if (status === 401) {
      clearStoredSession();
      onUnauthorizedHandler?.();
    }

    const body = error.response?.data;
    const normalized: ApiError = {
      status,
      message: body?.detail || body?.title || 'Could not reach the server. Please try again.',
      fieldErrors: body?.errors,
    };
    return Promise.reject(normalized);
  }
);