import type { IconName } from '@/components/ui/Icon';
import type { UserLevel } from '@/types/auth';

export interface NavItem {
  path: string;
  key: string;
  label: string;
  icon: IconName;
}

export type NavGroup = [string, NavItem[]];

const LEVEL_RANK: Record<UserLevel, number> = {
  DIRECTOR: 100,
  COO: 90,
  CTO: 90,
  COE_HEAD: 70,
  APH: 60,
  ENG_HEAD: 50,
  MODULE_LEAD: 40,
  SSE: 30,
  SE: 20,
  ASE: 10,
};

export function getNavGroups(level: UserLevel): NavGroup[] {
  const rank = LEVEL_RANK[level] ?? 0;
  const L: NavItem[] = [];
  const W: NavItem[] = [];
  const T: NavItem[] = [];
  const A: NavItem[] = [];

  const work: NavItem[] = [
    { path: '/logs', key: 'logs', label: 'Daily logs', icon: 'logs' },
    { path: '/approvals', key: 'approvals', label: 'Timesheets', icon: 'approvals' },
    { path: '/summaries', key: 'summaries', label: 'AI summaries', icon: 'summaries' },
    { path: '/reviews', key: 'reviews', label: 'Performance reviews', icon: 'reviews' },
    { path: '/engineers', key: 'engineers', label: 'People', icon: 'engineers' },
    { path: '/batches', key: 'batches', label: 'Batches', icon: 'batches' },
    { path: '/projects', key: 'projects', label: 'Projects', icon: 'projects' },
    { path: '/tasks', key: 'tasks', label: 'Tasks', icon: 'tasks' },
    { path: '/assign', key: 'assign', label: 'Assign work', icon: 'assign' },
  ];

  if (level === 'DIRECTOR') {
    L.push(
      { path: '/', key: 'overview', label: 'Executive overview', icon: 'overview' },
      { path: '/locations', key: 'locations', label: 'Locations', icon: 'locations' },
      { path: '/labs', key: 'labs', label: 'CoE labs', icon: 'labs' },
      { path: '/workload', key: 'workload', label: 'Workload', icon: 'workload' },
      { path: '/org', key: 'org', label: 'Organisation', icon: 'org' }
    );
    W.push(...work);
    A.push(
      { path: '/audit', key: 'audit', label: 'Audit log', icon: 'audit' },
      { path: '/sources', key: 'sources', label: 'Data sources', icon: 'sources' },
      { path: '/users', key: 'users', label: 'People and access', icon: 'users' }
    );
  } else if (level === 'COO') {
    L.push(
      { path: '/', key: 'overview', label: 'Operations', icon: 'locations' },
      { path: '/labs', key: 'labs', label: 'CoE labs', icon: 'labs' },
      { path: '/workload', key: 'workload', label: 'Workload', icon: 'workload' },
      { path: '/org', key: 'org', label: 'Organisation', icon: 'org' }
    );
    W.push(...work);
    A.push({ path: '/audit', key: 'audit', label: 'Audit log', icon: 'audit' });
  } else if (level === 'CTO') {
    L.push(
      { path: '/', key: 'overview', label: 'CoE labs', icon: 'labs' },
      { path: '/locations', key: 'locations', label: 'Locations', icon: 'locations' },
      { path: '/workload', key: 'workload', label: 'Workload', icon: 'workload' },
      { path: '/org', key: 'org', label: 'Organisation', icon: 'org' }
    );
    W.push(...work);
    A.push({ path: '/audit', key: 'audit', label: 'Audit log', icon: 'audit' });
  } else if (rank >= 50) {
    const isCoeLeader = level === 'COE_HEAD' || level === 'APH';
    W.push(
      {
        path: '/',
        key: 'overview',
        label: isCoeLeader ? 'Lab overview' : 'Team overview',
        icon: isCoeLeader ? 'labs' : 'overview',
      },
      ...work,
      { path: '/org', key: 'org', label: 'Organisation', icon: 'org' }
    );
    A.push({ path: '/audit', key: 'audit', label: 'Audit log', icon: 'audit' });
  } else {
    W.push(
      { path: '/', key: 'overview', label: 'My day', icon: 'overview' },
      { path: '/timesheet', key: 'timesheet', label: 'My timesheet', icon: 'timesheet' },
      {
        path: '/tasks',
        key: 'tasks',
        label: level === 'MODULE_LEAD' ? 'Team tasks' : 'My tasks',
        icon: 'tasks',
      },
      { path: '/batches', key: 'batches', label: 'My batches', icon: 'batches' },
      { path: '/projects', key: 'projects', label: 'My projects', icon: 'projects' },
      { path: '/summaries', key: 'summaries', label: 'AI summaries', icon: 'summaries' },
      {
        path: '/reviews',
        key: 'reviews',
        label: level === 'MODULE_LEAD' ? 'Performance reviews' : 'My review',
        icon: 'reviews',
      },
      { path: '/profile', key: 'profile', label: 'My profile', icon: 'profile' }
    );
    if (level === 'MODULE_LEAD') {
      T.push(
        { path: '/approvals', key: 'approvals', label: 'Timesheet approvals', icon: 'approvals' },
        { path: '/logs', key: 'logs', label: 'Team daily logs', icon: 'logs' },
        { path: '/engineers', key: 'engineers', label: 'My team', icon: 'engineers' },
        { path: '/assign', key: 'assign', label: 'Assign work', icon: 'assign' }
      );
    }
  }

  return (
    [
      ['Leadership', L],
      ['Workspace', W],
      ['Team lead', T],
      ['Administration', A],
    ] as NavGroup[]
  ).filter((g) => g[1].length > 0);
}