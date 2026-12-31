import type { PageQueryParams, PagedResponse } from '@/types/api';
import type {
  TaskAssignmentRequest,
  TaskCandidateResponse,
  TaskDetailResponse,
  TaskQueryParams,
  TaskRequest,
  TaskResponse,
  TaskStatusRequest,
  TaskUpdateRequest,
} from '@/types/tasks';
import { apiClient } from './client';
import { ENDPOINTS } from './endpoints';
import { cleanQueryParams } from './queryParams';

export const tasksApi = {
  async listByProject(
    projectId: string,
    params?: TaskQueryParams,
    signal?: AbortSignal
  ): Promise<PagedResponse<TaskResponse>> {
    const { data } = await apiClient.get<PagedResponse<TaskResponse>>(
      ENDPOINTS.TASKS.byProject(projectId),
      {
        params: cleanQueryParams(params),
        signal,
      }
    );
    return data;
  },

  async listAll(
    params?: TaskQueryParams,
    signal?: AbortSignal
  ): Promise<PagedResponse<TaskResponse>> {
    const { data } = await apiClient.get<PagedResponse<TaskResponse>>(ENDPOINTS.TASKS.BASE, {
      params: cleanQueryParams(params),
      signal,
    });
    return data;
  },

  async getById(id: string, signal?: AbortSignal): Promise<TaskDetailResponse> {
    const { data } = await apiClient.get<TaskDetailResponse>(ENDPOINTS.TASKS.byId(id), {
      signal,
    });
    return data;
  },

  async create(projectId: string, payload: TaskRequest): Promise<TaskResponse> {
    const { data } = await apiClient.post<TaskResponse>(
      ENDPOINTS.TASKS.byProject(projectId),
      payload
    );
    return data;
  },

  async update(id: string, payload: TaskUpdateRequest): Promise<TaskResponse> {
    const { data } = await apiClient.put<TaskResponse>(ENDPOINTS.TASKS.byId(id), payload);
    return data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(ENDPOINTS.TASKS.byId(id));
  },

  async updateStatus(id: string, payload: TaskStatusRequest): Promise<TaskResponse> {
    const { data } = await apiClient.post<TaskResponse>(ENDPOINTS.TASKS.status(id), payload);
    return data;
  },

  async getCandidates(
    id: string,
    params?: PageQueryParams,
    signal?: AbortSignal
  ): Promise<PagedResponse<TaskCandidateResponse>> {
    const { data } = await apiClient.get<PagedResponse<TaskCandidateResponse>>(
      ENDPOINTS.TASKS.candidates(id),
      {
        params: cleanQueryParams(params),
        signal,
      }
    );
    return data;
  },

  async assign(id: string, payload: TaskAssignmentRequest): Promise<TaskResponse> {
    const { data } = await apiClient.post<TaskResponse>(ENDPOINTS.TASKS.assignment(id), payload);
    return data;
  },
};
