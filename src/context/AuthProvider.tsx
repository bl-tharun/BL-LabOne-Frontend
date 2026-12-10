import React, { useCallback, useEffect, useState } from 'react';
import type { AuthUser } from '@/types/auth';
import { authApi } from '@/services/api/authApi';
import {
  clearStoredSession,
  EXPIRES_STORAGE_KEY,
  getAccessToken,
  setOnUnauthorized,
} from '@/services/api/client';
import { AuthContext } from './auth';

const REFRESH_BUFFER_MS = 3 * 60 * 1000;

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getAccessToken()));
  const [expiresAt, setExpiresAt] = useState<string | null>(() =>
    sessionStorage.getItem(EXPIRES_STORAGE_KEY)
  );

  const logout = useCallback(() => {
    clearStoredSession();
    setExpiresAt(null);
    setCurrentUser(null);
  }, []);

  useEffect(() => {
    setOnUnauthorized(() => {
      setExpiresAt(null);
      setCurrentUser(null);
    });
    return () => setOnUnauthorized(null);
  }, []);

  // On page reload, if a token exists in sessionStorage, fetch fresh /me
  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;

    let cancelled = false;
    authApi
      .getMe()
      .then((user) => {
        if (!cancelled) setCurrentUser(user);
      })
      .catch(() => {
        if (!cancelled) {
          clearStoredSession();
          setExpiresAt(null);
          setCurrentUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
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
        .catch(() => logout());
    }, delay);

    return () => window.clearTimeout(timer);
  }, [currentUser, expiresAt, logout]);

  const signInWithIdToken = useCallback(async (idToken: string): Promise<AuthUser> => {
    const tokenRes = await authApi.loginWithGoogle({ idToken });
    setExpiresAt(tokenRes.expiresAt);
    const user = await authApi.getMe();
    setCurrentUser(user);
    return user;
  }, []);

  return (
    <AuthContext.Provider value={{ currentUser, isLoading, signInWithIdToken, logout }}>
      {children}
    </AuthContext.Provider>
  );
};