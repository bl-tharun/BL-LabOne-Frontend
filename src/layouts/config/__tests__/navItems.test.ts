import { describe, expect, it } from 'vitest';
import type { AuthUser } from '@/types/auth';
import { getNavGroups } from '../navItems';

const makeUser = (overrides: Partial<AuthUser>): AuthUser => ({
  id: 'u1',
  fullName: 'Test User',
  email: 'test.user@example.com',
  designation: { code: 'SE', name: 'Software Engineer', rank: 20, logsTime: true },
  scope: { level: 'SELF', description: 'Own work', locationId: 'CHN', coeLabId: null },
  homePage: '/logs',
  ...overrides,
});

describe('getNavGroups', () => {
  it('shows self-service workspace items for an engineer', () => {
    const groups = getNavGroups(makeUser({}));
    const keys = groups.flatMap(([, items]) => items.map((i) => i.key));

    expect(keys).toEqual(['logs', 'timesheet', 'tasks', 'projects', 'profile']);
    expect(keys).not.toContain('audit');
    expect(keys).not.toContain('users');
  });

  it('shows lab workspace and audit log for a CoE lab head', () => {
    const labHead = makeUser({
      fullName: 'Test Lab Head',
      email: 'test.head@example.com',
      designation: { code: 'COE_HEAD', name: 'CoE Lab Head', rank: 70, logsTime: false },
      scope: { level: 'COE', description: 'Lab', locationId: 'CHN', coeLabId: 'c1' },
      homePage: '/engineers',
    });

    const keys = getNavGroups(labHead).flatMap(([, items]) => items.map((i) => i.key));
    expect(keys).toContain('engineers');
    expect(keys).toContain('assign');
    expect(keys).toContain('audit');
    expect(keys).not.toContain('users');
  });
});