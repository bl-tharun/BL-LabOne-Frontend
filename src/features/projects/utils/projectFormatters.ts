import type { ProjectStatus, ProjectType } from '@/types/projects';

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  PLANNING: 'Planning',
  ACTIVE: 'Active',
  ON_HOLD: 'On hold',
  COMPLETED: 'Completed',
};

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  INTERNAL: 'Internal',
  CLIENT: 'Client',
};

export const PROJECT_STATUS_BADGE_CLASS: Record<ProjectStatus, string> = {
  ACTIVE: 'ok',
  PLANNING: 'info',
  ON_HOLD: 'warn',
  COMPLETED: 'dim',
};
