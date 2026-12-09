import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { env } from '@/config/env';
import type { ApiError, FieldError } from '@/types/auth';

let inMemoryAccessToken: string | null = null;
let onUnauthorizedHandler: (() => void) | null = null;

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

export function clearStoredSession(): void {
  inMemoryAccessToken = null;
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
    if (inMemoryAccessToken && config.headers) {
      config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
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