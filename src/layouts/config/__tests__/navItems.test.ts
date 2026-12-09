import { describe, expect, it } from 'vitest';
import type { AuthUser } from '@/types/auth';
import { getNavGroups, resolveHomeRoute } from '../navItems';

interface RoleCase {
  code: string;
  name: string;
  rank: number;
  logsTime: boolean;
  scopeLevel: string;
  homePage: string;
  expectedHomeRoute: string;
  expectedKeys: string[];
}

const makeUser = (c: RoleCase): AuthUser => ({
  id: '0b5c1e2a-1111-4c2d-9e3f-000000000001',
  fullName: `Test ${c.name}`,
  email: `test.${c.code.toLowerCase()}@bridgelabz.com`,
  designation: {
    code: c.code,
    name: c.name,
    rank: c.rank,
    logsTime: c.logsTime,
  },
  scope: {
    level: c.scopeLevel,
    description: 'Test scope',
    locationId: 'loc-1',
    coeLabId: c.scopeLevel === 'COE_LAB_AND_REPORTING_LINE' ? 'coe-1' : null,
  },
  homePage: c.homePage,
});

const ROLE_CASES: RoleCase[] = [
  {
    code: 'CEO',
    name: 'CEO',
    rank: 100,
    logsTime: false,
    scopeLevel: 'ORG',
    homePage: 'reports',
    expectedHomeRoute: '/logs',
    expectedKeys: [
      'locations',
      'labs',
      'org',
      'engineers',
      'projects',
      'tasks',
      'assign',
      'approvals',
      'logs',
      'audit',
      'users',
    ],
  },
  {
    code: 'CTO',
    name: 'CTO',
    rank: 90,
    logsTime: false,
    scopeLevel: 'BELOW_CTO',
    homePage: 'reports',
    expectedHomeRoute: '/logs',
    expectedKeys: [
      'locations',
      'labs',
      'org',
      'engineers',
      'projects',
      'tasks',
      'assign',
      'approvals',
      'logs',
      'audit',
    ],
  },
  {
    code: 'COO',
    name: 'COO',
    rank: 80,
    logsTime: false,
    scopeLevel: 'ORG_BY_LOCATION',
    homePage: 'reports',
    expectedHomeRoute: '/logs',
    expectedKeys: [
      'locations',
      'labs',
      'org',
      'engineers',
      'projects',
      'tasks',
      'assign',
      'approvals',
      'logs',
      'audit',
    ],
  },
  {
    code: 'COE_HEAD',
    name: 'CoE Lab Head',
    rank: 70,
    logsTime: false,
    scopeLevel: 'COE_LAB_AND_REPORTING_LINE',
    homePage: 'approvals',
    expectedHomeRoute: '/approvals',
    expectedKeys: ['engineers', 'projects', 'tasks', 'assign', 'approvals', 'logs', 'org', 'audit'],
  },
  {
    code: 'ENG_LEAD',
    name: 'Engineering Lead',
    rank: 60,
    logsTime: false,
    scopeLevel: 'REPORTING_LINE',
    homePage: 'approvals',
    expectedHomeRoute: '/approvals',
    expectedKeys: ['engineers', 'projects', 'tasks', 'assign', 'approvals', 'logs', 'org', 'audit'],
  },
  {
    code: 'MODULE_LEAD',
    name: 'Module Lead',
    rank: 50,
    logsTime: true,
    scopeLevel: 'TEAM_AND_LED_PROJECTS',
    homePage: 'my-day',
    expectedHomeRoute: '/myday',
    expectedKeys: ['myday', 'timesheet', 'tasks', 'projects', 'profile', 'approvals', 'engineers', 'assign'],
  },
  {
    code: 'ASST_PRACTICE_HEAD',
    name: 'Assistant Practice Head',
    rank: 40,
    logsTime: false,
    scopeLevel: 'COE_LAB_AND_REPORTING_LINE',
    homePage: 'approvals',
    expectedHomeRoute: '/approvals',
    expectedKeys: ['engineers', 'projects', 'tasks', 'assign', 'approvals', 'logs', 'org', 'audit'],
  },
  {
    code: 'SSE',
    name: 'Senior Software Engineer',
    rank: 30,
    logsTime: true,
    scopeLevel: 'OWN',
    homePage: 'my-day',
    expectedHomeRoute: '/myday',
    expectedKeys: ['myday', 'timesheet', 'tasks', 'projects', 'profile'],
  },
  {
    code: 'SE',
    name: 'Software Engineer',
    rank: 20,
    logsTime: true,
    scopeLevel: 'OWN',
    homePage: 'my-day',
    expectedHomeRoute: '/myday',
    expectedKeys: ['myday', 'timesheet', 'tasks', 'projects', 'profile'],
  },
  {
    code: 'ASE',
    name: 'Associate Software Engineer',
    rank: 10,
    logsTime: true,
    scopeLevel: 'OWN',
    homePage: 'my-day',
    expectedHomeRoute: '/myday',
    expectedKeys: ['myday', 'timesheet', 'tasks', 'projects', 'profile'],
  },
];

describe('getNavGroups and resolveHomeRoute', () => {
  it.each(ROLE_CASES)('builds menu and home route for $code', (roleCase) => {
    const user = makeUser(roleCase);
    const keys = getNavGroups(user).flatMap(([, items]) => items.map((i) => i.key));

    expect(keys).toEqual(roleCase.expectedKeys);
    expect(resolveHomeRoute(user)).toBe(roleCase.expectedHomeRoute);
  });

  it('falls back to the first sidebar item when homePage is unknown', () => {
    const ceoWithUnknownHome = makeUser({
      ...ROLE_CASES[0],
      homePage: 'overview',
    });
    expect(resolveHomeRoute(ceoWithUnknownHome)).toBe('/locations');
  });
});