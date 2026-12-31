import type { PageQueryParams } from './api';

export type ProjectType = 'INTERNAL' | 'CLIENT';
export type ProjectStatus = 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED';

export interface ProjectMemberResponse {
  userId: string;
  fullName: string;
  designationCode: string;
  locationId: string | null;
  role: string;
  plannedHoursWeek: number;
  lead: boolean;
  addedAt: string;
}

export interface ProjectTeamMemberResponse extends ProjectMemberResponse {
  loggedHoursThisWeek: number;
  openTasks: number;
}

export interface ProjectKpiResponse {
  totalTasks: number;
  doneTasks: number;
  donePercent: number;
  inProgress: number;
  inReview: number;
  pending: number;
  unassigned: number;
  overdue: number;
  blocked: number;
  loggedHours: number;
  estimateHours: number;
}

export interface ProjectResponse {
  id: string;
  name: string;
  type: ProjectType;
  coeLabId: string | null;
  coeLabName: string | null;
  leadId: string;
  leadName: string;
  status: ProjectStatus;
  startDate: string;
  endDate: string;
  description: string | null;
  plannedHoursWeek: number;
  members: ProjectMemberResponse[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface ProjectDetailResponse {
  id: string;
  name: string;
  type: ProjectType;
  coeLabId: string | null;
  coeLabName: string | null;
  leadId: string;
  leadName: string;
  status: ProjectStatus;
  startDate: string;
  endDate: string;
  description: string | null;
  plannedHoursWeek: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  kpis: ProjectKpiResponse;
  weekStart: string;
  team: ProjectTeamMemberResponse[];
  version: number;
}

export interface ProjectRequest {
  name: string;
  type?: ProjectType;
  coeLabId?: string | null;
  leadId: string;
  leadPlannedHoursWeek?: number;
  status?: ProjectStatus;
  startDate: string;
  endDate: string;
  description?: string | null;
}

export interface ProjectUpdateRequest extends ProjectRequest {
  version: number;
}

export interface ProjectMemberRequest {
  userId: string;
  role: string;
  plannedHoursWeek: number;
}

export interface ProjectMemberUpdateRequest {
  role: string;
  plannedHoursWeek: number;
}

export type ProjectQueryParams = PageQueryParams & {
  coeLabId?: string;
  status?: ProjectStatus;
  [key: string]: unknown;
};

