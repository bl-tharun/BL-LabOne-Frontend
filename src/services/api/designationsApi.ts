import type { PagedResponse, PageQueryParams } from '@/types/api';
import type { DesignationResponse } from '@/types/org';
import { apiClient } from './client';
import { ENDPOINTS } from './endpoints';
import { cleanQueryParams } from './queryParams';

export const designationsApi = {
  async list(
    params?: PageQueryParams,
    signal?: AbortSignal
  ): Promise<PagedResponse<DesignationResponse>> {
    const { data } = await apiClient.get<PagedResponse<DesignationResponse>>(
      ENDPOINTS.DESIGNATIONS.BASE,
      {
        params: cleanQueryParams(params),
        signal,
      }
    );
    return data;
  },

  async getByCode(code: string, signal?: AbortSignal): Promise<DesignationResponse> {
    const { data } = await apiClient.get<DesignationResponse>(ENDPOINTS.DESIGNATIONS.byCode(code), {
      signal,
    });
    return data;
  },
};
