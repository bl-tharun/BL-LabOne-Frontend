import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import {
  apiClient,
  getAccessToken,
  setAccessToken,
  setOnUnauthorized,
} from '../client';
import { ENDPOINTS } from '../endpoints';

describe('apiClient 401 handling', () => {
  beforeEach(() => {
    setAccessToken(null);
  });

  it('clears the in-memory token and triggers onUnauthorized on 401 from /auth/refresh', async () => {
    setAccessToken('expired-jwt');
    const onUnauthorized = vi.fn();
    setOnUnauthorized(onUnauthorized);

    const error = new AxiosError(
      'Unauthorized',
      'ERR_BAD_REQUEST',
      { url: ENDPOINTS.AUTH.REFRESH } as InternalAxiosRequestConfig,
      undefined,
      {
        status: 401,
        data: { title: 'Unauthorized', detail: 'Authentication required' },
      } as AxiosResponse
    );

    const rejectedHandler = (
      apiClient.interceptors.response as unknown as {
        handlers: { rejected: (err: unknown) => Promise<never> }[];
      }
    ).handlers[0].rejected;

    await expect(rejectedHandler(error)).rejects.toMatchObject({
      status: 401,
      message: 'Authentication required',
    });
    expect(getAccessToken()).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });
});