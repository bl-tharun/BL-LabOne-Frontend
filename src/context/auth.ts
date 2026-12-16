import { createContext, useContext } from 'react';
import type { AuthUser } from '@/types/auth';

export interface AuthContextValue {
  currentUser: AuthUser | null;
  isLoading: boolean;
  /** Set when a reload could not reach the server; the stored session is kept. */
  restoreError: string | null;
  signInWithIdToken: (idToken: string) => Promise<AuthUser>;
  signInWithDevAccount: (email: string, secret: string) => Promise<AuthUser>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}