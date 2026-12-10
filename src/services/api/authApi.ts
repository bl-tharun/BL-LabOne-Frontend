import type { AuthTokenResponse, AuthUser, GoogleLoginRequest } from '@/types/auth';
import { apiClient, setAccessSession } from './client';
import { ENDPOINTS } from './endpoints';

export const authApi = {
  async loginWithGoogle(payload: GoogleLoginRequest): Promise<AuthTokenResponse> {
    const { data } = await apiClient.post<AuthTokenResponse>(ENDPOINTS.AUTH.GOOGLE, payload);
    setAccessSession(data.token, data.expiresAt);
    return data;
  },

  async getMe(): Promise<AuthUser> {
    const { data } = await apiClient.get<AuthUser>(ENDPOINTS.ME);
    return data;
  },

  async refreshToken(): Promise<AuthTokenResponse> {
    const { data } = await apiClient.post<AuthTokenResponse>(ENDPOINTS.AUTH.REFRESH);
    setAccessSession(data.token, data.expiresAt);
    return data;
  },
};