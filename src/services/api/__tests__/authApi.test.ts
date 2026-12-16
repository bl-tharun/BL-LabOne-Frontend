import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/types/auth';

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

const { apiClient, getAccessToken, getRefreshToken, setAccessSession } = await import('../client');
const { authApi } = await import('../authApi');

const user = { id: 'u-1', fullName: 'Test Engineer' } as AuthUser;
const inOneHour = () => new Date(Date.now() + 60 * 60 * 1000).toISOString();

describe('authApi.restoreSession', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is signed out without calling the API when nothing is stored', async () => {
    const get = vi.spyOn(apiClient, 'get');
    await expect(authApi.restoreSession()).resolves.toEqual({ kind: 'signed-out' });
    expect(get).not.toHaveBeenCalled();
  });

  it('keeps the user signed in after a reload with a valid token', async () => {
    const expiresAt = inOneHour();
    setAccessSession('jwt', expiresAt, 'refresh-1');
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: user });

    await expect(authApi.restoreSession()).resolves.toEqual({ kind: 'signed-in', user, expiresAt });
  });

  it('keeps the stored session when the server cannot be reached', async () => {
    setAccessSession('jwt', inOneHour(), 'refresh-1');
    vi.spyOn(apiClient, 'get').mockRejectedValue({ status: 0, message: 'timeout' });

    const result = await authApi.restoreSession();
    expect(result.kind).toBe('unreachable');
    expect(getAccessToken()).toBe('jwt');
    expect(getRefreshToken()).toBe('refresh-1');
  });

  it('clears the session when /me is rejected with 401', async () => {
    setAccessSession('jwt', inOneHour(), 'refresh-1');
    vi.spyOn(apiClient, 'get').mockRejectedValue({ status: 401, message: 'Unauthorized' });

    await expect(authApi.restoreSession()).resolves.toEqual({ kind: 'signed-out' });
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
  });

  it('renews an expired JWT with the refresh token before loading /me', async () => {
    setAccessSession('old-jwt', new Date(Date.now() - 1000).toISOString(), 'refresh-1');
    const newExpiry = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { token: 'new-jwt', expiresAt: newExpiry, refreshToken: 'refresh-2' },
    });
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: user });

    await expect(authApi.restoreSession()).resolves.toEqual({
      kind: 'signed-in',
      user,
      expiresAt: newExpiry,
    });
    expect(post).toHaveBeenCalledWith('/auth/refresh', { refreshToken: 'refresh-1' });
    expect(getAccessToken()).toBe('new-jwt');
    expect(getRefreshToken()).toBe('refresh-2');
  });
});

describe('authApi.loginWithDevSignIn', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('posts normalized email with secret header and stores the session tokens', async () => {
    const expiresAt = inOneHour();
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: {
        token: 'dev-jwt',
        expiresAt,
        refreshToken: 'dev-refresh',
        refreshExpiresAt: '2026-12-18T10:00:00Z',
      },
    });

    const res = await authApi.loginWithDevSignIn(
      { email: '  Tharun@BL.TEST ' },
      'staging-secret'
    );

    expect(post).toHaveBeenCalledWith(
      '/auth/dev-sign-in',
      { email: 'tharun@bl.test' },
      { headers: { 'X-Dev-Sign-In-Secret': 'staging-secret' }, timeout: 60_000 }
    );
    expect(res.token).toBe('dev-jwt');
    expect(getAccessToken()).toBe('dev-jwt');
    expect(getRefreshToken()).toBe('dev-refresh');
  });

  it('does not store session tokens when dev-sign-in fails', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValue({
      status: 401,
      message: 'You do not have access to LabOne from dev-sign-in',
    });

    await expect(
      authApi.loginWithDevSignIn({ email: 'unknown@bl.test' }, 'bad-secret')
    ).rejects.toMatchObject({ status: 401 });
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
  });
});
