import type { PageQueryParams } from './api';

export type UserStatus = 'ACTIVE' | 'INACTIVE';

export interface UserSkillResponse {
  skillId: number;
  skillName: string;
  level: number;
}

export interface UserSkillRequest {
  skillName: string;
  level: number;
}

export interface AppUserResponse {
  id: string;
  email: string;
  fullName: string;
  designationCode: string;
  locationId: string | null;
  coeLabId: string | null;
  baseCode: string | null;
  managerId: string | null;
  qualification: string | null;
  branch: string | null;
  totalExpMonths: number | null;
  blExpMonths: number | null;
  joinedOn: string | null;
  capacityHours: number | null;
  status: UserStatus;
  skills: UserSkillResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface AppUserRequest {
  email: string;
  fullName: string;
  designationCode: string;
  locationId?: string | null;
  coeLabId?: string | null;
  baseCode?: string | null;
  managerId?: string | null;
  qualification?: string | null;
  branch?: string | null;
  totalExpMonths?: number | null;
  blExpMonths?: number | null;
  joinedOn?: string | null;
  capacityHours?: number | null;
}

export interface UserStatusRequest {
  status: UserStatus;
}

export interface UsersQueryParams extends PageQueryParams {
  locationId?: string;
  coeLabId?: string;
  designationCode?: string;
  status?: UserStatus;
  skill?: string;
}
