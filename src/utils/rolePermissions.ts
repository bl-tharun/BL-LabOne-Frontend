import type { AuthUser } from '@/types/auth';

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
  return user.designation.rank >= 60;
}

export function canManagePerson(
  actor: AuthUser,
  target: { id: string },
  targetRank: number
): boolean {
  if (actor.designation.code === 'CEO') return true;
  if (actor.designation.rank < 60) return false;
  return target.id !== actor.id && targetRank < actor.designation.rank;
}

export function canDeletePerson(
  actor: AuthUser,
  target: { id: string },
  targetRank: number
): boolean {
  if (target.id === actor.id) return false;
  return canManagePerson(actor, target, targetRank);
}

export function canToggleUserStatus(actor: AuthUser, targetId: string): boolean {
  return actor.designation.code === 'CEO' && targetId !== actor.id;
}

export function canEditUserSkills(
  actor: AuthUser,
  targetId: string,
  targetRank: number
): boolean {
  if (actor.id === targetId) return true;
  if (actor.designation.code === 'CEO') return true;
  return actor.designation.rank >= 40 && targetRank < actor.designation.rank;
}
