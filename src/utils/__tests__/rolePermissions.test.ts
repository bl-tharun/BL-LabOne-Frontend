import { describe, expect, it } from 'vitest';
import type { AuthUser } from '@/types/auth';
import {
  canAddPeople,
  canDeletePerson,
  canEditUserSkills,
  canManageCoeLabs,
  canManageLocations,
  canManagePerson,
  canToggleUserStatus,
} from '../rolePermissions';

const makeUser = (id: string, code: string, rank: number): AuthUser => ({
  id,
  fullName: code,
  email: `${code.toLowerCase()}@bl.test`,
  designation: { code, name: code, rank, logsTime: rank <= 40 },
  scope: { level: 'ALL', description: 'Scope', locationId: null, coeLabId: null },
  homePage: 'overview',
});

describe('rolePermissions', () => {
  const ceo = makeUser('u-ceo', 'CEO', 100);
  const coo = makeUser('u-coo', 'COO', 90);
  const cto = makeUser('u-cto', 'CTO', 90);
  const coeHead = makeUser('u-head', 'COE_HEAD', 70);
  const engLead = makeUser('u-eng', 'ENG_HEAD', 50);
  const modLead = makeUser('u-mod', 'MODULE_LEAD', 40);

  it('enforces location and CoE lab management rules', () => {
    expect(canManageLocations(ceo)).toBe(true);
    expect(canManageLocations(coo)).toBe(true);
    expect(canManageLocations(cto)).toBe(false);

    expect(canManageCoeLabs(ceo)).toBe(true);
    expect(canManageCoeLabs(cto)).toBe(true);
    expect(canManageCoeLabs(coo)).toBe(false);
  });

  it('enforces rank rules for adding, editing, deleting, and status toggling', () => {
    expect(canAddPeople(coeHead)).toBe(true);
    expect(canAddPeople(engLead)).toBe(false);

    expect(canManagePerson(ceo, { id: 'u-cto' }, 90)).toBe(true);
    expect(canManagePerson(coeHead, { id: 'u-se' }, 20)).toBe(true);
    expect(canManagePerson(coeHead, { id: 'u-cto' }, 90)).toBe(false);
    expect(canDeletePerson(ceo, { id: 'u-ceo' }, 100)).toBe(false);
    expect(canDeletePerson(ceo, { id: 'u-se' }, 20)).toBe(true);

    expect(canToggleUserStatus(ceo, 'u-se')).toBe(true);
    expect(canToggleUserStatus(ceo, 'u-ceo')).toBe(false);
    expect(canToggleUserStatus(cto, 'u-se')).toBe(false);
  });

  it('allows skill edits for self or lower-ranked reports from module lead up', () => {
    expect(canEditUserSkills(modLead, 'u-se', 20)).toBe(true);
    expect(canEditUserSkills(modLead, 'u-head', 70)).toBe(false);
    expect(canEditUserSkills(makeUser('u-se', 'SE', 20), 'u-se', 20)).toBe(true);
  });
});
