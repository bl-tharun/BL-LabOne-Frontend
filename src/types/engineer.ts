export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'BLOCKED' | 'IN_REVIEW' | 'DONE';
export type TaskPriority = 'High' | 'Medium' | 'Low';
export type ActivityType =
  | 'TASK'
  | 'MENTOR'
  | 'EVAL'
  | 'MEET'
  | 'INTERVIEW'
  | 'LEARN'
  | 'OTHER'
  | 'CLASS'
  | 'LEAVE';

export type TimesheetStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'RETURNED';

export interface EngineerTask {
  id: string;
  key: string;
  title: string;
  contextName: string;
  assignedBy: string;
  status: TaskStatus;
  pri: TaskPriority;
  due: string;
  note?: string;
}

export interface EngineerProject {
  id: string;
  name: string;
  type: 'Internal' | 'Client';
  leadName: string;
  role: string;
  hoursPerWeek: number;
  start: string;
  end: string;
  status: 'Active' | 'Planning' | 'Completed';
  desc: string;
}

export interface EngineerBatch {
  id: string;
  code: string;
  college: string;
  track: string;
  sem: number;
  role: 'Primary' | 'Co-mentor';
  hoursPerWeek: number;
  schedule: string;
  students: number;
  att: number;
  avg: number;
  risk: number;
}

export interface EngineerResponsibility {
  id: string;
  title: string;
  category: string;
  hoursPerWeek: number;
  from: string;
  assignedBy: string;
  desc: string;
  ack: boolean;
  status: 'Active' | 'Ended';
}

export interface TimeEntry {
  id: string;
  date: string;
  type: ActivityType;
  refName: string;
  min: number;
  note: string;
  auto?: boolean;
}

export interface DailyLogSummary {
  date: string;
  status: 'Submitted' | 'Auto-written';
  at: string;
  minutes: number;
  summary: string;
}

export interface TimesheetRow {
  key: string;
  label: string;
  subtitle: string;
  cells: number[]; // 6 days (Mon-Sat) in minutes
  planHours: number | null;
}