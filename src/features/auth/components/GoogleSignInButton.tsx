import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { GoogleLogin, type CredentialResponse } from '@react-oauth/google';
import { useAuth } from '@/context/auth';
import { resolveHomeRoute } from '@/layouts/config/navItems';
import type { ApiError } from '@/types/auth';

export const GoogleSignInButton: React.FC = () => {
  const { signInWithIdToken } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSuccess = async (response: CredentialResponse) => {
    if (!response.credential) {
      setError('Google did not return an ID token. Please try again.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const user = await signInWithIdToken(response.credential);
      const requestedPath = `${location.pathname}${location.search}`;
      const target =
        requestedPath && requestedPath !== '/' && location.pathname !== '/login'
          ? requestedPath
          : resolveHomeRoute(user);
      navigate(target, { replace: true });
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Sign-in failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      {isSubmitting ? (
        <button type="button" className="btn primary gbtn" disabled aria-busy="true">
          <span className="spinner" aria-hidden="true" />
          Signing in to LabOne…
        </button>
      ) : (
        /* hosted_domain is a UI hint only; the backend enforces domain access */
        <GoogleLogin
          hosted_domain="bridgelabz.com"
          text="continue_with"
          size="large"
          width="360"
          onSuccess={handleSuccess}
          onError={() => setError('Google sign-in was cancelled or failed.')}
        />
      )}
      {error && (
        <p className="err" style={{ marginTop: 10, maxWidth: 420 }}>
          {error}
        </p>
      )}
    </div>
  );
};