import { describe, expect, it } from 'vitest';
import type { AuthUser } from '@/types/auth';
import { resolvePostLoginPath } from '../postLoginRedirect';

const ceoUser: AuthUser = {
  id: 'u-1',
  fullName: 'Tharun',
  email: 'tharun@bl.test',
  designation: { code: 'CEO', name: 'CEO', rank: 100, logsTime: false },
  scope: { level: 'ALL', description: 'Whole organisation', locationId: null, coeLabId: null },
  homePage: 'overview',
};

describe('resolvePostLoginPath', () => {
  it('routes to the user home page when logging in from /login or /', () => {
    expect(resolvePostLoginPath({ pathname: '/login', search: '' }, ceoUser)).toBe('/overview');
    expect(resolvePostLoginPath({ pathname: '/', search: '' }, ceoUser)).toBe('/overview');
  });

  it('preserves deep links with query parameters', () => {
    expect(
      resolvePostLoginPath({ pathname: '/engineers', search: '?loc=CHN' }, ceoUser)
    ).toBe('/engineers?loc=CHN');
  });
});
