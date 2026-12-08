import React, { createContext, useCallback, useContext, useState } from 'react';
import type { AuthUser } from '@/types/auth';
import { authApi } from '@/services/api/authApi';

const USER_KEY = 'labzone-auth-user';

// TODO: Remove temporary bypass once backend Google OAuth is ready
const DEV_BYPASS_AUTH = import.meta.env.VITE_BYPASS_AUTH === 'true';
const DEV_BYPASS_USER: AuthUser = {
  id: 'o1',
  name: 'Vivek Bansal',
  email: 'vivek.bansal@company.com',
  level: 'DIRECTOR', // Change to 'COO', 'CTO', 'COE_HEAD', 'ENG_HEAD', 'MODULE_LEAD', or 'SE' to preview other nav items
  loc: 'ALL',
  active: true,
};

interface AuthContextValue {
  currentUser: AuthUser | null;
  setSessionUser: (user: AuthUser) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      if (raw) return JSON.parse(raw) as AuthUser;
    } catch {
      // ignore
    }
    return DEV_BYPASS_AUTH ? DEV_BYPASS_USER : null;
  });

  const setSessionUser = useCallback((user: AuthUser) => {
    setCurrentUser(user);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    localStorage.removeItem(USER_KEY);
    setCurrentUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ currentUser, setSessionUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}