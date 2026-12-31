import type { PagedResponse } from '@/types/api';
import type {
  EngineerWorkloadResponse,
  ExecutiveHeadcountResponse,
  ExecutiveKpiResponse,
  ExecutiveWorkloadQueryParams,
  HeadcountEmployeeItemResponse,
  HeadcountEmployeesQueryParams,
} from '@/types/executive';
import { apiClient } from './client';
import { ENDPOINTS } from './endpoints';
import { cleanQueryParams } from './queryParams';

export const executiveApi = {
  async getKpis(signal?: AbortSignal): Promise<ExecutiveKpiResponse> {
    const { data } = await apiClient.get<ExecutiveKpiResponse>(ENDPOINTS.EXECUTIVE.KPIS, {
      signal,
    });
    return data;
  },

  async getHeadcount(signal?: AbortSignal): Promise<ExecutiveHeadcountResponse> {
    const { data } = await apiClient.get<ExecutiveHeadcountResponse>(
      ENDPOINTS.EXECUTIVE.HEADCOUNT,
      { signal }
    );
    return data;
  },

  async listHeadcountEmployees(
    params?: HeadcountEmployeesQueryParams,
    signal?: AbortSignal
  ): Promise<PagedResponse<HeadcountEmployeeItemResponse>> {
    const { data } = await apiClient.get<PagedResponse<HeadcountEmployeeItemResponse>>(
      ENDPOINTS.EXECUTIVE.HEADCOUNT_EMPLOYEES,
      {
        params: cleanQueryParams(params),
        signal,
      }
    );
    return data;
  },

  async listWorkload(
    params?: ExecutiveWorkloadQueryParams,
    signal?: AbortSignal
  ): Promise<PagedResponse<EngineerWorkloadResponse>> {
    const { data } = await apiClient.get<PagedResponse<EngineerWorkloadResponse>>(
      ENDPOINTS.EXECUTIVE.WORKLOAD,
      {
        params: cleanQueryParams(params),
        signal,
      }
    );
    return data;
  },
};
