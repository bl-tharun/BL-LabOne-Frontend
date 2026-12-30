import type { TaskPriority, TaskStatus } from '@/types/tasks';

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: 'To do',
  IN_PROGRESS: 'In progress',
  BLOCKED: 'Blocked',
  IN_REVIEW: 'In review',
  DONE: 'Done',
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low',
};

export const TASK_STATUS_BADGE_CLASS: Record<TaskStatus, string> = {
  TODO: 'dim',
  IN_PROGRESS: 'info',
  BLOCKED: 'bad',
  IN_REVIEW: 'warn',
  DONE: 'ok',
};
