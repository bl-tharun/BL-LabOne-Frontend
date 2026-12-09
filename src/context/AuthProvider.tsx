import React, { useCallback, useEffect, useState } from 'react';
import type { AuthUser } from '@/types/auth';
import { authApi } from '@/services/api/authApi';
import { clearStoredSession, setOnUnauthorized } from '@/services/api/client';
import { AuthContext } from './auth';

const REFRESH_BUFFER_MS = 3 * 60 * 1000;

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isLoading] = useState<boolean>(false);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);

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

  // Proactively refresh the 8-hour Bearer JWT before expiresAt while the app is open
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