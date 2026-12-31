import type { PageQueryParams } from './api';

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'BLOCKED' | 'IN_REVIEW' | 'DONE';
export type TaskPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export interface TaskResponse {
  id: string;
  projectId: string;
  projectName: string;
  title: string;
  description: string | null;
  skills: string[];
  assigneeId: string | null;
  assigneeName: string | null;
  assignedBy: string | null;
  assignedByName: string | null;
  assignedAt: string | null;
  status: TaskStatus;
  blockedReason: string | null;
  priority: TaskPriority;
  startDate: string | null;
  dueDate: string;
  completedOn: string | null;
  estimateHours: number;
  loggedHours: number;
  overdue: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface TaskHistoryResponse {
  fromStatus: TaskStatus | null;
  toStatus: TaskStatus;
  source: 'MANUAL' | 'TIMESHEET';
  note: string | null;
  changedBy: string;
  changedByName: string;
  changedAt: string;
}

export interface TaskDetailResponse {
  task: TaskResponse;
  history: TaskHistoryResponse[];
}

export interface TaskCandidateResponse {
  userId: string;
  fullName: string;
  designationCode: string;
  designationName: string;
  matchedSkills: string[];
  capacityHours: number;
  plannedHoursWeek: number;
  freeHours: number;
  projectMember: boolean;
  openTasks: number;
}

export interface TaskRequest {
  title: string;
  description?: string | null;
  skills?: string[];
  estimateHours?: number;
  priority?: TaskPriority;
  startDate?: string | null;
  dueDate: string;
}

export interface TaskUpdateRequest extends TaskRequest {
  version: number;
}

export interface TaskAssignmentRequest {
  assigneeId: string;
  startDate: string;
  dueDate: string;
  priority: TaskPriority;
  version: number;
}

export interface TaskStatusRequest {
  status: TaskStatus;
  reason?: string | null;
}

export type TaskQueryParams = PageQueryParams & {
  projectId?: string;
  assigneeId?: string;
  status?: TaskStatus;
  overdue?: boolean;
  unassigned?: boolean;
  [key: string]: unknown;
};
