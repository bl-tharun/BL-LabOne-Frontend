export type TimesheetDayStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'RETURNED' | 'AUTO_WRITTEN';

export type TimesheetActivityType =
  | 'PROJECT_WORK'
  | 'CLASS'
  | 'DOUBT_CLEARING'
  | 'EVALUATION'
  | 'MEETING'
  | 'INTERVIEW'
  | 'LEARNING'
  | 'OTHER';

export interface TimesheetEntryResponse {
  id: string;
  timesheetDayId: string;
  workDate: string;
  activityType: string;
  projectId: string | null;
  projectName: string | null;
  taskId: string | null;
  taskTitle: string | null;
  minutes: number;
  workStatus: string | null;
  description: string;
  autoAdded: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TimesheetDayResponse {
  id: string | null;
  userId: string;
  workDate: string;
  status: TimesheetDayStatus;
  totalMinutes: number;
  belowTargetFlag: boolean;
  overTenHoursFlag: boolean;
  blockers: string | null;
  nextPlan: string | null;
  summary: string | null;
  submittedAt: string | null;
  reviewerId: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  entries: TimesheetEntryResponse[];
}

export interface TimesheetWeekResponse {
  weekStart: string;
  weekEnd: string;
  dailyTargetMinutes: number;
  totalWeekMinutes: number;
  days: TimesheetDayResponse[];
}

export interface TimesheetEntryRequest {
  activityType: string;
  projectId?: string | null;
  taskId?: string | null;
  minutes: number;
  workStatus?: string | null;
  description: string;
}

export interface TimesheetSubmitRequest {
  blockers?: string | null;
  nextPlan?: string | null;
}
