import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { GoogleLogin, type CredentialResponse } from '@react-oauth/google';
import { useAuth } from '@/context/auth';
import type { ApiError } from '@/types/auth';

export const GoogleSignInButton: React.FC = () => {
  const { signInWithIdToken } = useAuth();
  const navigate = useNavigate();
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
      await signInWithIdToken(response.credential);
      navigate('/', { replace: true });
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Sign-in failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <div style={{ opacity: isSubmitting ? 0.6 : 1, pointerEvents: isSubmitting ? 'none' : 'auto' }}>
        <GoogleLogin
          hosted_domain="bridgelabz.com"
          text="continue_with"
          size="large"
          width="360"
          onSuccess={handleSuccess}
          onError={() => setError('Google sign-in was cancelled or failed.')}
        />
      </div>
      {error && (
        <p className="err" style={{ marginTop: 10, maxWidth: 420 }}>
          {error}
        </p>
      )}
    </div>
  );
};