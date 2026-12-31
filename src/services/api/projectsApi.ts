import type { PagedResponse } from '@/types/api';
import type {
  ProjectDetailResponse,
  ProjectMemberRequest,
  ProjectMemberResponse,
  ProjectMemberUpdateRequest,
  ProjectQueryParams,
  ProjectRequest,
  ProjectResponse,
  ProjectUpdateRequest,
} from '@/types/projects';
import { apiClient } from './client';
import { ENDPOINTS } from './endpoints';
import { cleanQueryParams } from './queryParams';

export const projectsApi = {
  async list(
    params?: ProjectQueryParams,
    signal?: AbortSignal
  ): Promise<PagedResponse<ProjectResponse>> {
    const { data } = await apiClient.get<PagedResponse<ProjectResponse>>(ENDPOINTS.PROJECTS.BASE, {
      params: cleanQueryParams(params),
      signal,
    });
    return data;
  },

  async getById(id: string, signal?: AbortSignal): Promise<ProjectDetailResponse> {
    const { data } = await apiClient.get<ProjectDetailResponse>(ENDPOINTS.PROJECTS.byId(id), {
      signal,
    });
    return data;
  },

  async create(payload: ProjectRequest): Promise<ProjectResponse> {
    const { data } = await apiClient.post<ProjectResponse>(ENDPOINTS.PROJECTS.BASE, payload);
    return data;
  },

  async update(id: string, payload: ProjectUpdateRequest): Promise<ProjectResponse> {
    const { data } = await apiClient.put<ProjectResponse>(ENDPOINTS.PROJECTS.byId(id), payload);
    return data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(ENDPOINTS.PROJECTS.byId(id));
  },

  async addMember(id: string, payload: ProjectMemberRequest): Promise<ProjectMemberResponse> {
    const { data } = await apiClient.post<ProjectMemberResponse>(
      ENDPOINTS.PROJECTS.members(id),
      payload
    );
    return data;
  },

  async updateMember(
    id: string,
    userId: string,
    payload: ProjectMemberUpdateRequest
  ): Promise<ProjectMemberResponse> {
    const { data } = await apiClient.put<ProjectMemberResponse>(
      ENDPOINTS.PROJECTS.memberById(id, userId),
      payload
    );
    return data;
  },

  async removeMember(id: string, userId: string): Promise<void> {
    await apiClient.delete(ENDPOINTS.PROJECTS.memberById(id, userId));
  },
};

