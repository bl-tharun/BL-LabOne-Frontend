const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const rawGoogleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();

if (import.meta.env.PROD) {
  if (!rawApiBaseUrl) {
    throw new Error('Missing required environment variable: VITE_API_BASE_URL');
  }
  if (!rawGoogleClientId) {
    throw new Error('Missing required environment variable: VITE_GOOGLE_CLIENT_ID');
  }
}

export const env = {
  apiBaseUrl: rawApiBaseUrl || 'http://localhost:8080/api/v1',
  googleClientId: rawGoogleClientId || '',
} as const;