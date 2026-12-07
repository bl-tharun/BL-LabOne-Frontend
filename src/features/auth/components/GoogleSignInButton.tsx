import React from 'react';
import { Button } from '@/components/ui/Button';
import { useGoogleSignIn } from '../hooks/useGoogleSignIn';

const GoogleGIcon: React.FC = () => (
  <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" style={{ stroke: 'none' }}>
    <path
      fill="#EA4335"
      d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
    />
    <path
      fill="#4285F4"
      d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
    />
    <path
      fill="#FBBC05"
      d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.1-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 13.5s.6 4.5 1.6 6.5l3.7-2.9v-2.3z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.9C3.5 21.4 7.4 24 12 24z"
    />
  </svg>
);

export const GoogleSignInButton: React.FC = () => {
  const { signInWithGoogle, isLoading, error } = useGoogleSignIn();

  return (
    <div>
      <Button variant="primary" className="gbtn" disabled={isLoading} onClick={signInWithGoogle}>
        <GoogleGIcon />
        {isLoading ? 'Signing in with Google…' : 'Continue with Google'}
      </Button>
      {error && (
        <p className="err" style={{ marginTop: 10, maxWidth: 420 }}>
          {error}
        </p>
      )}
    </div>
  );
};