export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1',
  useMockApi: import.meta.env.VITE_USE_MOCK !== 'false',
  google: {
    clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
    projectId: import.meta.env.VITE_GOOGLE_PROJECT_ID || '',
    redirectUri:
      import.meta.env.VITE_GOOGLE_REDIRECT_URI || 'http://localhost:8080/login/oauth2/code/google',
  },
} as const;

export const isGoogleClientIdConfigured = (): boolean => {
  const id = env.google.clientId.trim();
  return Boolean(id) && !id.includes('*') && id.endsWith('.apps.googleusercontent.com');
};