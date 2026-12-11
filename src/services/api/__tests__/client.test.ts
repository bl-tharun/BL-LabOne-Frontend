import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, type AxiosResponse } from 'axios';
import {
  apiClient,
  getAccessToken,
  setAccessSession,
  setOnUnauthorized,
} from '../client';

const createStorageMock = () => {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
};

vi.stubGlobal('sessionStorage', createStorageMock());

describe('apiClient 401 handling', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('clears the sessionStorage token and triggers onUnauthorized on 401', async () => {
    setAccessSession('expired-jwt', '2026-12-10T19:00:00Z');
    const onUnauthorized = vi.fn();
    setOnUnauthorized(onUnauthorized);

    const error = new AxiosError(
      'Unauthorized',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 401,
        data: { title: 'Unauthorized', detail: 'Token expired' },
      } as AxiosResponse
    );

    const rejectedHandler = (
      apiClient.interceptors.response as unknown as {
        handlers: { rejected: (err: unknown) => Promise<never> }[];
      }
    ).handlers[0].rejected;

    await expect(rejectedHandler(error)).rejects.toMatchObject({
      status: 401,
      message: 'Token expired',
    });
    expect(getAccessToken()).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('normalizes RFC 9457 problem JSON validation errors from an errors array', async () => {
    const error = new AxiosError(
      'Bad Request',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 400,
        data: {
          title: 'Validation failed',
          detail: 'One or more fields are invalid',
          errors: [
            { field: 'email', message: 'must be a well-formed email address' },
            { field: 'code', defaultMessage: 'must not be blank' },
          ],
        },
      } as AxiosResponse
    );

    const rejectedHandler = (
      apiClient.interceptors.response as unknown as {
        handlers: { rejected: (err: unknown) => Promise<never> }[];
      }
    ).handlers[0].rejected;

    await expect(rejectedHandler(error)).rejects.toEqual({
      status: 400,
      title: 'Validation failed',
      detail: 'One or more fields are invalid',
      message: 'One or more fields are invalid',
      fieldErrors: [
        { field: 'email', message: 'must be a well-formed email address' },
        { field: 'code', message: 'must not be blank' },
      ],
    });
  });

  it('normalizes problem JSON field errors when provided as an object map', async () => {
    setAccessSession('active-jwt', '2026-12-10T19:00:00Z');
    const error = new AxiosError(
      'Not Found',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 404,
        data: {
          title: 'Not Found',
          detail: 'User not found',
          errors: { id: 'No user in scope' },
        },
      } as AxiosResponse
    );

    const rejectedHandler = (
      apiClient.interceptors.response as unknown as {
        handlers: { rejected: (err: unknown) => Promise<never> }[];
      }
    ).handlers[0].rejected;

    await expect(rejectedHandler(error)).rejects.toEqual({
      status: 404,
      title: 'Not Found',
      detail: 'User not found',
      message: 'User not found',
      fieldErrors: [{ field: 'id', message: 'No user in scope' }],
    });
    expect(getAccessToken()).toBe('active-jwt');
  });
});