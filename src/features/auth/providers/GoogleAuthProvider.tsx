import React from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { env } from '@/config/env';

export const GoogleAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <GoogleOAuthProvider clientId={env.googleClientId || 'unconfigured'}>
    {children}
  </GoogleOAuthProvider>
);