import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { env } from '@/config/env';
import type { ApiError, FieldError } from '@/types/api';

export const TOKEN_STORAGE_KEY = 'labone-token';
export const EXPIRES_STORAGE_KEY = 'labone-expires-at';
export const REFRESH_STORAGE_KEY = 'labone-refresh-token';

let onUnauthorizedHandler: (() => void) | null = null;

interface RawProblemFieldError {
  field?: unknown;
  message?: unknown;
  defaultMessage?: unknown;
}

interface ProblemDetailsBody {
  title?: string;
  detail?: string;
  errors?: RawProblemFieldError[] | Record<string, unknown>;
  fieldErrors?: RawProblemFieldError[] | Record<string, unknown>;
}

function normalizeFieldErrors(
  raw: RawProblemFieldError[] | Record<string, unknown> | undefined
): FieldError[] | undefined {
  if (!raw) return undefined;

  if (Array.isArray(raw)) {
    const parsed = raw
      .map((item) => ({
        field: typeof item?.field === 'string' ? item.field.trim() : '',
        message:
          typeof item?.message === 'string'
            ? item.message.trim()
            : typeof item?.defaultMessage === 'string'
              ? item.defaultMessage.trim()
              : '',
      }))
      .filter((item) => item.message.length > 0);
    return parsed.length > 0 ? parsed : undefined;
  }

  if (typeof raw === 'object') {
    const parsed = Object.entries(raw)
      .map(([field, message]) => ({
        field: field.trim(),
        message: typeof message === 'string' ? message.trim() : String(message ?? '').trim(),
      }))
      .filter((item) => item.message.length > 0);
    return parsed.length > 0 ? parsed : undefined;
  }

  return undefined;
}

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

function defaultMessageForStatus(status: number): string {
  if (status === 401) return 'Your session has expired. Please sign in again.';
  if (status === 403) return "You don't have access to perform this action.";
  if (status === 404) return 'Record not found or outside your scope.';
  if (status === 409) return 'This action conflicts with the current state. Reload and try again.';
  if (status >= 500) return 'Server error. Please try again in a moment.';
  return 'Could not reach the server. Please try again.';
}

function attachInterceptors(instance: AxiosInstance): AxiosInstance {
  instance.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      const token = getAccessToken();
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  instance.interceptors.response.use(
    (response) => response,
    (error: AxiosError<ProblemDetailsBody>) => {
      const status = error.response?.status ?? 0;

      if (status === 401) {
        clearStoredSession();
        onUnauthorizedHandler?.();
      }

      const body = error.response?.data;
      const fieldErrors = normalizeFieldErrors(body?.errors ?? body?.fieldErrors);
      const normalized: ApiError = {
        status,
        title: body?.title,
        detail: body?.detail,
        message: body?.detail || body?.title || defaultMessageForStatus(status),
        ...(fieldErrors ? { fieldErrors } : {}),
      };
      return Promise.reject(normalized);
    }
  );

  return instance;
}

export const apiClient = attachInterceptors(
  axios.create({
    baseURL: env.apiBaseUrl,
    timeout: 15000,
    headers: { 'Content-Type': 'application/json' },
  })
);

export const importApiClient = attachInterceptors(
  axios.create({
    baseURL: env.importApiBaseUrl,
    timeout: 60000,
  })
);
