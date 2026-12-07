import { env } from '@/config/env';
import type { ApiResponse, AuthSessionResponse, GoogleAuthPayload } from '@/types/auth';
import { apiClient, TOKEN_STORAGE_KEY } from './client';
import { ENDPOINTS } from './endpoints';

export const authApi = {
  async loginWithGoogle(payload: GoogleAuthPayload): Promise<AuthSessionResponse> {
    if (env.useMockApi) {
      // Mock fallback when backend is not running yet
      return {
        user: {
          id: 'o1',
          name: 'Vivek Bansal',
          email: 'vivek.bansal@company.com',
          level: 'DIRECTOR',
          loc: 'ALL',
          active: true,
        },
        accessToken: 'mock-google-jwt',
      };
    }

    const { data } = await apiClient.post<ApiResponse<AuthSessionResponse>>(
      ENDPOINTS.AUTH.GOOGLE_CALLBACK,
      payload
    );

    if (data.data.accessToken) {
      localStorage.setItem(TOKEN_STORAGE_KEY, data.data.accessToken);
    }
    return data.data;
  },

  async logout(): Promise<void> {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    if (!env.useMockApi) {
      await apiClient.post(ENDPOINTS.AUTH.LOGOUT);
    }
  },
};