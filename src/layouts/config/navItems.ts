import type { IconName } from '@/components/ui/Icon';
import type { AuthUser } from '@/types/auth';

export interface NavItem {
  path: string;
  key: string;
  label: string;
  icon: IconName;
}

export type NavGroup = [string, NavItem[]];

export function getNavGroups(user: AuthUser): NavGroup[] {
  const { code, rank } = user.designation;
  const scopeLevel = user.scope.level;
  const isDirector = code === 'DIRECTOR';
  const isOrgWide = isDirector || code === 'COO' || code === 'CTO' || scopeLevel === 'ORG';
  const isCoeLeader = code === 'COE_HEAD' || code === 'APH' || scopeLevel === 'COE';

  const O: NavItem[] = [];
  const W: NavItem[] = [];
  const T: NavItem[] = [];
  const A: NavItem[] = [];

  if (isOrgWide) {
    O.push(
      { path: '/locations', key: 'locations', label: 'Locations', icon: 'locations' },
      { path: '/labs', key: 'labs', label: 'CoE labs', icon: 'labs' },
      { path: '/org', key: 'org', label: 'Organisation', icon: 'org' }
    );
    W.push(
      { path: '/engineers', key: 'engineers', label: 'People', icon: 'engineers' },
      { path: '/projects', key: 'projects', label: 'Projects', icon: 'projects' },
      { path: '/tasks', key: 'tasks', label: 'Tasks', icon: 'tasks' },
      { path: '/assign', key: 'assign', label: 'Assign work', icon: 'assign' },
      { path: '/approvals', key: 'approvals', label: 'Timesheets', icon: 'approvals' },
      { path: '/logs', key: 'logs', label: 'Daily logs', icon: 'logs' }
    );
    A.push({ path: '/audit', key: 'audit', label: 'Audit log', icon: 'audit' });
    if (isDirector) {
      A.push({ path: '/users', key: 'users', label: 'People and access', icon: 'users' });
    }
  } else if (rank >= 50 || isCoeLeader) {
    W.push(
      { path: '/engineers', key: 'engineers', label: 'People', icon: 'engineers' },
      { path: '/projects', key: 'projects', label: 'Projects', icon: 'projects' },
      { path: '/tasks', key: 'tasks', label: 'Tasks', icon: 'tasks' },
      { path: '/assign', key: 'assign', label: 'Assign work', icon: 'assign' },
      { path: '/approvals', key: 'approvals', label: 'Timesheets', icon: 'approvals' },
      { path: '/logs', key: 'logs', label: 'Daily logs', icon: 'logs' },
      { path: '/org', key: 'org', label: 'Organisation', icon: 'org' }
    );
    A.push({ path: '/audit', key: 'audit', label: 'Audit log', icon: 'audit' });
  } else {
    W.push(
      { path: '/logs', key: 'logs', label: 'My day', icon: 'logs' },
      { path: '/timesheet', key: 'timesheet', label: 'My timesheet', icon: 'timesheet' },
      {
        path: '/tasks',
        key: 'tasks',
        label: code === 'MODULE_LEAD' ? 'Team tasks' : 'My tasks',
        icon: 'tasks',
      },
      { path: '/projects', key: 'projects', label: 'My projects', icon: 'projects' },
      { path: '/profile', key: 'profile', label: 'My profile', icon: 'profile' }
    );

    if (code === 'MODULE_LEAD') {
      T.push(
        { path: '/approvals', key: 'approvals', label: 'Timesheet approvals', icon: 'approvals' },
        { path: '/engineers', key: 'engineers', label: 'My team', icon: 'engineers' },
        { path: '/assign', key: 'assign', label: 'Assign work', icon: 'assign' }
      );
    }
  }

  return (
    [
      ['Organisation', O],
      ['Workspace', W],
      ['Team lead', T],
      ['Administration', A],
    ] as NavGroup[]
  ).filter((g) => g[1].length > 0);
}