import type { IconName } from '@/components/ui/Icon';
import type { AuthUser } from '@/types/auth';

export interface NavItem {
  path: string;
  key: string;
  label: string;
  icon: IconName;
}

export type NavGroup = [string, NavItem[]];

const ORG_WIDE_CODES = new Set(['CEO', 'CTO', 'COO']);
const LAB_AND_ENG_LEAD_CODES = new Set(['COE_HEAD', 'ENG_LEAD', 'ASST_PRACTICE_HEAD']);

const HOME_PAGE_ROUTES: Record<string, string> = {
  overview: '/overview',
  reports: '/logs',
  approvals: '/approvals',
  'my-day': '/myday',
};

export function getNavGroups(user: AuthUser): NavGroup[] {
  const { code, logsTime } = user.designation;

  const O: NavItem[] = [];
  const W: NavItem[] = [];
  const T: NavItem[] = [];
  const A: NavItem[] = [];

  if (ORG_WIDE_CODES.has(code)) {
    O.push(
      { path: '/overview', key: 'overview', label: 'Executive overview', icon: 'overview' },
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
      { path: '/logs', key: 'logs', label: 'Daily report', icon: 'logs' }
    );
    if (logsTime) {
      W.push({ path: '/timesheet', key: 'timesheet', label: 'My timesheet', icon: 'timesheet' });
    }
    A.push({ path: '/audit', key: 'audit', label: 'Audit log', icon: 'audit' });
    if (code === 'CEO') {
      A.push({ path: '/users', key: 'users', label: 'People and access', icon: 'users' });
    }
  } else if (LAB_AND_ENG_LEAD_CODES.has(code)) {
    W.push(
      { path: '/engineers', key: 'engineers', label: 'People', icon: 'engineers' },
      { path: '/projects', key: 'projects', label: 'Projects', icon: 'projects' },
      { path: '/tasks', key: 'tasks', label: 'Tasks', icon: 'tasks' },
      { path: '/assign', key: 'assign', label: 'Assign work', icon: 'assign' },
      { path: '/approvals', key: 'approvals', label: 'Timesheets', icon: 'approvals' },
      { path: '/logs', key: 'logs', label: 'Daily logs', icon: 'logs' },
      { path: '/org', key: 'org', label: 'Organisation', icon: 'org' }
    );
    if (logsTime) {
      W.push({ path: '/timesheet', key: 'timesheet', label: 'My timesheet', icon: 'timesheet' });
    }
    A.push({ path: '/audit', key: 'audit', label: 'Audit log', icon: 'audit' });
  } else {
    W.push({ path: '/myday', key: 'myday', label: 'My day', icon: 'logs' });
    if (logsTime) {
      W.push({ path: '/timesheet', key: 'timesheet', label: 'My timesheet', icon: 'timesheet' });
    }
    W.push(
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

export function getAllowedPaths(user: AuthUser): Set<string> {
  return new Set(getNavGroups(user).flatMap(([, items]) => items.map((item) => item.path)));
}

export function resolveHomeRoute(user: AuthUser): string {
  const mapped = HOME_PAGE_ROUTES[user.homePage];
  const allowed = getAllowedPaths(user);
  if (mapped && allowed.has(mapped)) return mapped;

  const firstSidebarItem = getNavGroups(user)[0]?.[1]?.[0];
  return firstSidebarItem?.path || '/tasks';
}