import type { AuthUser } from '@/types/auth';

// Designations holding MANAGE_PEOPLE in the backend (V3 migration). /me doesn't return permissions yet.
const MANAGE_PEOPLE_DESIGNATIONS = ['CEO', 'COO', 'CTO', 'COE_HEAD', 'ASST_PRACTICE_HEAD'];
// Only the CEO acts on C-level users; the CTO and COO can't act on each other.
const C_LEVEL_DESIGNATIONS = ['CEO', 'COO', 'CTO'];

export interface PersonTarget {
  id: string;
  designationCode: string;
}

export function isOrgWideRole(user: AuthUser): boolean {
  return ['CEO', 'COO', 'CTO'].includes(user.designation.code);
}

export function canManageLocations(user: AuthUser): boolean {
  return ['CEO', 'COO'].includes(user.designation.code);
}

export function canManageCoeLabs(user: AuthUser): boolean {
  return ['CEO', 'CTO'].includes(user.designation.code);
}

export function canAddPeople(user: AuthUser): boolean {
  return MANAGE_PEOPLE_DESIGNATIONS.includes(user.designation.code);
}

export function canImportTeamSheet(user: AuthUser): boolean {
  return user.designation.code === 'CEO';
}

const MANAGE_PROJECTS_DESIGNATIONS = [
  'CEO',
  'COO',
  'CTO',
  'COE_HEAD',
  'ASST_PRACTICE_HEAD',
  'ENG_LEAD',
];

export function canManageProjects(user: AuthUser): boolean {
  return MANAGE_PROJECTS_DESIGNATIONS.includes(user.designation.code);
}

/** Others than the C-level manage their own lab's projects, or one without a lab whose lead they can see. */
export function canManageProject(
  user: AuthUser,
  project: { coeLabId: string | null; leadId: string },
  canSeeLead: boolean
): boolean {
  if (!canManageProjects(user)) return false;
  if (isOrgWideRole(user)) return true;
  return project.coeLabId ? project.coeLabId === user.scope.coeLabId : canSeeLead;
}

export function canAssignTasks(user: AuthUser): boolean {
  return user.designation.rank >= 40;
}

/** Module Leads manage tasks only in projects they lead or are a member of. */
export function canManageProjectTasks(
  user: AuthUser,
  project: { leadId: string; members: { userId: string }[] }
): boolean {
  if (!canAssignTasks(user)) return false;
  return (
    user.designation.code !== 'MODULE_LEAD' ||
    project.leadId === user.id ||
    project.members.some((m) => m.userId === user.id)
  );
}

export function canCompleteTasks(user: AuthUser): boolean {
  return user.designation.rank >= 40;
}

/** targetRank is undefined while designations are loading; then nothing is allowed. */
export function canManagePerson(
  actor: AuthUser,
  target: PersonTarget,
  targetRank: number | undefined
): boolean {
  if (targetRank === undefined) return false;
  if (actor.designation.code === 'CEO') return true;
  if (!canAddPeople(actor) || target.id === actor.id) return false;
  if (C_LEVEL_DESIGNATIONS.includes(target.designationCode.toUpperCase())) return false;
  return targetRank < actor.designation.rank;
}

export function canDeletePerson(
  actor: AuthUser,
  target: PersonTarget,
  targetRank: number | undefined
): boolean {
  if (target.id === actor.id) return false;
  return canManagePerson(actor, target, targetRank);
}

export function canToggleUserStatus(
  actor: AuthUser,
  target: PersonTarget,
  targetRank: number | undefined
): boolean {
  return canDeletePerson(actor, target, targetRank);
}

export function canEditUserSkills(
  actor: AuthUser,
  target: PersonTarget,
  targetRank: number | undefined
): boolean {
  if (actor.id === target.id) return true;
  return canManagePerson(actor, target, targetRank);
}
