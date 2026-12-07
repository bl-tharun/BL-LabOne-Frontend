import { useCallback, useState } from 'react';
import { useGoogleLogin } from '@react-oauth/google';
import { useAuth } from '@/context/AuthContext';
import { authApi } from '@/services/api/authApi';
import type { ApiError } from '@/services/api/client';
import { useGoogleAuthConfig } from '../providers/GoogleAuthProvider';

export function useGoogleSignIn() {
  const { setSessionUser } = useAuth();
  const { redirectUri, isConfigured } = useGoogleAuthConfig();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const googleLogin = useGoogleLogin({
    flow: 'auth-code',
    ux_mode: 'popup',
    onSuccess: async (codeResponse) => {
      setIsLoading(true);
      setError(null);
      try {
        const session = await authApi.loginWithGoogle({
          code: codeResponse.code,
          redirectUri,
        });
        setSessionUser(session.user);
      } catch (err) {
        const apiErr = err as ApiError;
        setError(apiErr?.message || 'Google sign-in failed. Please try again.');
      } finally {
        setIsLoading(false);
      }
    },
    onError: (errResponse) => {
      setError(
        errResponse.error_description ||
          errResponse.error ||
          'Google sign-in was cancelled or blocked.'
      );
      setIsLoading(false);
    },
    onNonOAuthError: (nonOAuthErr) => {
      setError(
        nonOAuthErr.type === 'popup_closed'
          ? 'Google sign-in popup was closed before completing.'
          : 'Google sign-in popup could not be opened. Check popup blocker settings.'
      );
      setIsLoading(false);
    },
  });

  const signInWithGoogle = useCallback(() => {
    setError(null);
    if (!isConfigured) {
      setError(
        'Google Client ID in .env is masked or missing. Replace VITE_GOOGLE_CLIENT_ID with your full OAuth Client ID.'
      );
      return;
    }
    googleLogin();
  }, [isConfigured, googleLogin]);

  return { signInWithGoogle, isLoading, error, isConfigured };
}