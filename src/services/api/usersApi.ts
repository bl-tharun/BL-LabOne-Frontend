import type {
  AppUserRequest,
  AppUserResponse,
  UserSkillRequest,
  UsersQueryParams,
  UserStatusRequest,
} from '@/types/people';
import { apiClient } from './client';
import { createCrudService } from './crudService';
import { ENDPOINTS } from './endpoints';

const baseUsersService = createCrudService<AppUserResponse, AppUserRequest, UsersQueryParams>(
  ENDPOINTS.USERS.BASE
);

export const usersApi = {
  ...baseUsersService,

  async updateSkills(id: string, skills: UserSkillRequest[]): Promise<AppUserResponse> {
    const { data } = await apiClient.put<AppUserResponse>(ENDPOINTS.USERS.skills(id), skills);
    return data;
  },

  async updateStatus(id: string, payload: UserStatusRequest): Promise<AppUserResponse> {
    const { data } = await apiClient.patch<AppUserResponse>(ENDPOINTS.USERS.status(id), payload);
    return data;
  },
};
