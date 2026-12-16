import React, { useCallback, useEffect, useState } from 'react';
import type { AuthTokenResponse, AuthUser } from '@/types/auth';
import { authApi } from '@/services/api/authApi';
import {
  clearStoredSession,
  getAccessToken,
  getRefreshToken,
  getStoredExpiresAt,
  setOnUnauthorized,
} from '@/services/api/client';
import { AuthContext } from './auth';

const REFRESH_BUFFER_MS = 3 * 60 * 1000;

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getAccessToken()));
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(() => getStoredExpiresAt());

  const logout = useCallback(() => {
    const refreshToken = getRefreshToken();
    clearStoredSession();
    setExpiresAt(null);
    setCurrentUser(null);
    if (refreshToken) {
      // Best effort: the user is signed out locally even if the server can't be reached.
      authApi.logout(refreshToken).catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    setOnUnauthorized(() => {
      setExpiresAt(null);
      setCurrentUser(null);
    });
    return () => setOnUnauthorized(null);
  }, []);

  // Another tab renewed the shared session; reschedule this tab's refresh timer.
  useEffect(() => authApi.onSessionRotated((session) => setExpiresAt(session.expiresAt)), []);

  // On page reload, restore the session from sessionStorage
  useEffect(() => {
    if (!getAccessToken()) return;

    let cancelled = false;
    authApi.restoreSession().then((result) => {
      if (cancelled) return;
      if (result.kind === 'signed-in') {
        setExpiresAt(result.expiresAt);
        setCurrentUser(result.user);
      } else if (result.kind === 'unreachable') {
        setRestoreError(result.message);
      } else {
        setExpiresAt(null);
      }
      setIsLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Proactively refresh before expiresAt while the tab is open
  useEffect(() => {
    if (!currentUser || !expiresAt) return;
    const expiryMs = Date.parse(expiresAt);
    if (Number.isNaN(expiryMs)) return;

    const delay = Math.max(expiryMs - Date.now() - REFRESH_BUFFER_MS, 5000);
    const timer = window.setTimeout(() => {
      authApi
        .refreshToken()
        .then((res) => setExpiresAt(res.expiresAt))
        .catch((err) => {
          // A network error leaves the session as is; the next request retries or gets a 401.
          if (authApi.isSessionRejected(err)) logout();
        });
    }, delay);

    return () => window.clearTimeout(timer);
  }, [currentUser, expiresAt, logout]);

  const completeSignIn = useCallback(async (tokenRes: AuthTokenResponse): Promise<AuthUser> => {
    let user: AuthUser;
    try {
      user = await authApi.getMe();
    } catch (err) {
      // Don't leave tokens behind that a reload would silently sign in with.
      clearStoredSession();
      throw err;
    }
    setExpiresAt(tokenRes.expiresAt);
    setRestoreError(null);
    setCurrentUser(user);
    return user;
  }, []);

  const signInWithIdToken = useCallback(
    async (idToken: string): Promise<AuthUser> => {
      const tokenRes = await authApi.loginWithGoogle({ idToken });
      return completeSignIn(tokenRes);
    },
    [completeSignIn]
  );

  const signInWithDevAccount = useCallback(
    async (email: string, secret: string): Promise<AuthUser> => {
      const tokenRes = await authApi.loginWithDevSignIn({ email }, secret);
      return completeSignIn(tokenRes);
    },
    [completeSignIn]
  );

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isLoading,
        restoreError,
        signInWithIdToken,
        signInWithDevAccount,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
