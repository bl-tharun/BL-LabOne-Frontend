import React, { createContext, useContext } from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { env, isGoogleClientIdConfigured } from '@/config/env';

interface GoogleAuthConfigContextValue {
  clientId: string;
  redirectUri: string;
  isConfigured: boolean;
}

const GoogleAuthConfigContext = createContext<GoogleAuthConfigContextValue>({
  clientId: env.google.clientId,
  redirectUri: env.google.redirectUri,
  isConfigured: false,
});

export const useGoogleAuthConfig = () => useContext(GoogleAuthConfigContext);

export const GoogleAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const configured = isGoogleClientIdConfigured();
  const safeClientId = env.google.clientId || 'unconfigured-google-client-id';

  return (
    <GoogleAuthConfigContext.Provider
      value={{
        clientId: env.google.clientId,
        redirectUri: env.google.redirectUri,
        isConfigured: configured,
      }}
    >
      <GoogleOAuthProvider clientId={safeClientId}>{children}</GoogleOAuthProvider>
    </GoogleAuthConfigContext.Provider>
  );
};