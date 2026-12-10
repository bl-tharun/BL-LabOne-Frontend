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
});