import { describe, expect, it } from 'vitest';
import type { AuthUser } from '@/types/auth';
import {
  canAddPeople,
  canDeletePerson,
  canEditUserSkills,
  canImportTeamSheet,
  canManageCoeLabs,
  canManageLocations,
  canManagePerson,
  canManageProject,
  canManageProjectTasks,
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
  const engLead = makeUser('u-eng', 'ENG_LEAD', 60);
  const aph = makeUser('u-aph', 'ASST_PRACTICE_HEAD', 40);
  const se = { id: 'u-se', designationCode: 'SE' };
  const ctoTarget = { id: 'u-cto', designationCode: 'CTO' };
  const cooTarget = { id: 'u-coo', designationCode: 'COO' };

  it('limits project changes to the own lab, or to a visible lead without a lab', () => {
    const head = { ...coeHead, scope: { ...coeHead.scope, coeLabId: 'lab-1' } };
    const inLab = (coeLabId: string | null) => ({ coeLabId, leadId: 'u-x' });

    expect(canManageProject(ceo, inLab('lab-2'), false)).toBe(true);
    expect(canManageProject(head, inLab('lab-1'), false)).toBe(true);
    expect(canManageProject(head, inLab('lab-2'), true)).toBe(false);
    expect(canManageProject(head, inLab(null), true)).toBe(true);
    expect(canManageProject(head, inLab(null), false)).toBe(false);
    expect(canManageProject(makeUser('u-ml', 'MODULE_LEAD', 50), inLab(null), true)).toBe(false);
  });

  it('lets Module Leads manage tasks only in projects they lead or belong to', () => {
    const lead = makeUser('u-ml', 'MODULE_LEAD', 50);
    expect(canManageProjectTasks(lead, { leadId: 'u-ml', members: [] })).toBe(true);
    expect(canManageProjectTasks(lead, { leadId: 'u-x', members: [{ userId: 'u-ml' }] })).toBe(true);
    expect(canManageProjectTasks(lead, { leadId: 'u-x', members: [] })).toBe(false);
    expect(canManageProjectTasks(engLead, { leadId: 'u-x', members: [] })).toBe(true);
  });

  it('enforces location and CoE lab management rules', () => {
    expect(canManageLocations(ceo)).toBe(true);
    expect(canManageLocations(coo)).toBe(true);
    expect(canManageLocations(cto)).toBe(false);

    expect(canManageCoeLabs(ceo)).toBe(true);
    expect(canManageCoeLabs(cto)).toBe(true);
    expect(canManageCoeLabs(coo)).toBe(false);
  });

  it('enforces rank rules for adding, editing, deleting, and status toggling', () => {
    // Only MANAGE_PEOPLE holders add people, whatever their rank.
    expect(canAddPeople(coeHead)).toBe(true);
    expect(canAddPeople(aph)).toBe(true);
    expect(canAddPeople(engLead)).toBe(false);

    expect(canManagePerson(ceo, ctoTarget, 90)).toBe(true);
    expect(canManagePerson(coeHead, se, 20)).toBe(true);
    expect(canManagePerson(aph, se, 20)).toBe(true);
    expect(canManagePerson(engLead, se, 20)).toBe(false);
    expect(canManagePerson(coeHead, ctoTarget, 90)).toBe(false);
    // C-level peers can't act on each other.
    expect(canManagePerson(cto, cooTarget, 80)).toBe(false);
    expect(canManagePerson(coo, ctoTarget, 90)).toBe(false);
    // Unknown target rank (designations still loading) allows nothing.
    expect(canManagePerson(coeHead, se, undefined)).toBe(false);

    expect(canDeletePerson(ceo, { id: 'u-ceo', designationCode: 'CEO' }, 100)).toBe(false);
    expect(canDeletePerson(ceo, se, 20)).toBe(true);

    expect(canToggleUserStatus(ceo, se, 20)).toBe(true);
    expect(canToggleUserStatus(ceo, { id: 'u-ceo', designationCode: 'CEO' }, 100)).toBe(false);
    expect(canToggleUserStatus(cto, se, 20)).toBe(true);
    expect(canToggleUserStatus(engLead, se, 20)).toBe(false);
  });

  it('allows skill edits for self, or for people the actor can manage', () => {
    expect(canEditUserSkills(coeHead, se, 20)).toBe(true);
    expect(canEditUserSkills(coeHead, { id: 'u-cto', designationCode: 'CTO' }, 90)).toBe(false);
    expect(canEditUserSkills(engLead, se, 20)).toBe(false);
    expect(canEditUserSkills(makeUser('u-se', 'SE', 20), se, 20)).toBe(true);
  });

  it('allows team-sheet import only for the CEO', () => {
    expect(canImportTeamSheet(ceo)).toBe(true);
    expect(canImportTeamSheet(coo)).toBe(false);
    expect(canImportTeamSheet(cto)).toBe(false);
    expect(canImportTeamSheet(coeHead)).toBe(false);
    expect(canImportTeamSheet(engLead)).toBe(false);
    expect(canImportTeamSheet(aph)).toBe(false);
  });
});
