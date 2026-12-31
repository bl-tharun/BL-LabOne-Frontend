const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const rawImportApiBaseUrl = import.meta.env.VITE_IMPORT_API_BASE_URL?.trim();
const rawGoogleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
// Never on in a production-mode build: staging builds with `npm run build:staging` (--mode staging).
const devSignInEnabled =
  import.meta.env.MODE !== 'production' &&
  import.meta.env.VITE_DEV_SIGN_IN?.trim().toLowerCase() === 'true';

function normalizeImportBaseUrl(rawUrl: string | undefined): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.replace(/\/+$/, '');
  return trimmed.endsWith('/api/v1') ? trimmed : `${trimmed}/api/v1`;
}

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
  importApiBaseUrl: normalizeImportBaseUrl(rawImportApiBaseUrl),
  googleClientId: rawGoogleClientId || '',
  devSignInEnabled,
} as const;
