import type {
  ApiError,
  AuthTokenResponse,
  AuthUser,
  DevSignInRequest,
  GoogleLoginRequest,
} from '@/types/auth';
import {
  apiClient,
  clearStoredSession,
  getAccessToken,
  getRefreshToken,
  getStoredExpiresAt,
  setAccessSession,
} from './client';
import { ENDPOINTS } from './endpoints';

const REFRESH_LOCK = 'labone-refresh';
// A session renewed by another tab within this window is fresh enough; don't refresh again.
const FRESH_SESSION_MS = 10 * 60 * 1000;
// shortcut: holds the lock briefly so other tabs get the broadcast before they refresh; a shared worker would remove the wait.
const BROADCAST_GRACE_MS = 300;
// Render staging cold-starts can take up to ~60s on the first sign-in request.
const AUTH_TIMEOUT_MS = 60_000;

interface RotatedSession extends AuthTokenResponse {
  previousRefreshToken: string | null;
}

export type RestoreResult =
  | { kind: 'signed-in'; user: AuthUser; expiresAt: string | null }
  | { kind: 'signed-out' }
  | { kind: 'unreachable'; message: string };

const sessionChannel =
  typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('labone-session') : null;
const rotationListeners = new Set<(session: AuthTokenResponse) => void>();

// A duplicated tab starts with the same sessionStorage. When one tab rotates the shared refresh token,
// the others adopt the new one instead of replaying the old token, which the backend treats as theft.
sessionChannel?.addEventListener('message', (event: MessageEvent<RotatedSession>) => {
  const rotated = event.data;
  if (!rotated?.previousRefreshToken || rotated.previousRefreshToken !== getRefreshToken()) return;
  setAccessSession(rotated.token, rotated.expiresAt, rotated.refreshToken);
  rotationListeners.forEach((listener) => listener(rotated));
});

function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
  return locks ? locks.request(REFRESH_LOCK, task) : task();
}

const isSessionRejected = (err: unknown): boolean => {
  const status = (err as ApiError | undefined)?.status;
  return status === 400 || status === 401;
};

export const authApi = {
  async loginWithGoogle(payload: GoogleLoginRequest): Promise<AuthTokenResponse> {
    const { data } = await apiClient.post<AuthTokenResponse>(ENDPOINTS.AUTH.GOOGLE, payload, {
      timeout: AUTH_TIMEOUT_MS,
    });
    setAccessSession(data.token, data.expiresAt, data.refreshToken);
    return data;
  },

  async loginWithDevSignIn(payload: DevSignInRequest, secret: string): Promise<AuthTokenResponse> {
    const { data } = await apiClient.post<AuthTokenResponse>(
      ENDPOINTS.AUTH.DEV_SIGN_IN,
      { email: payload.email.trim().toLowerCase() },
      {
        headers: { 'X-Dev-Sign-In-Secret': secret },
        timeout: AUTH_TIMEOUT_MS,
      }
    );
    setAccessSession(data.token, data.expiresAt, data.refreshToken);
    return data;
  },

  async getMe(): Promise<AuthUser> {
    const { data } = await apiClient.get<AuthUser>(ENDPOINTS.ME);
    return data;
  },

  /** Renews the session with the refresh token; only one tab at a time does this. */
  async refreshToken(): Promise<AuthTokenResponse> {
    return withRefreshLock(async () => {
      const token = getAccessToken();
      const expiresAt = getStoredExpiresAt();
      if (token && expiresAt && Date.parse(expiresAt) - Date.now() > FRESH_SESSION_MS) {
        // Another tab renewed it while this one waited for the lock.
        return { token, expiresAt, refreshToken: getRefreshToken() ?? undefined };
      }

      const previousRefreshToken = getRefreshToken();
      const { data } = await apiClient.post<AuthTokenResponse>(
        ENDPOINTS.AUTH.REFRESH,
        previousRefreshToken ? { refreshToken: previousRefreshToken } : undefined
      );
      setAccessSession(data.token, data.expiresAt, data.refreshToken);
      if (sessionChannel && previousRefreshToken) {
        sessionChannel.postMessage({ ...data, previousRefreshToken } satisfies RotatedSession);
        await new Promise((resolve) => setTimeout(resolve, BROADCAST_GRACE_MS));
      }
      return data;
    });
  },

  /** Revokes the refresh token on the server. The caller clears local storage. */
  async logout(refreshToken: string): Promise<void> {
    await apiClient.post(ENDPOINTS.AUTH.LOGOUT, { refreshToken });
  },

  /** Restores the session after a page reload. Only a rejected session signs the user out. */
  async restoreSession(): Promise<RestoreResult> {
    if (!getAccessToken()) return { kind: 'signed-out' };
    try {
      const expiresAt = getStoredExpiresAt();
      if (!expiresAt || Date.parse(expiresAt) <= Date.now()) {
        await authApi.refreshToken();
      }
      const user = await authApi.getMe();
      return { kind: 'signed-in', user, expiresAt: getStoredExpiresAt() };
    } catch (err) {
      if (isSessionRejected(err)) {
        clearStoredSession();
        return { kind: 'signed-out' };
      }
      return {
        kind: 'unreachable',
        message: 'Could not reach LabOne. You are still signed in; try again in a moment.',
      };
    }
  },

  isSessionRejected,

  onSessionRotated(listener: (session: AuthTokenResponse) => void): () => void {
    rotationListeners.add(listener);
    return () => rotationListeners.delete(listener);
  },
};
