import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { projectsApi } from '@/services/api/projectsApi';
import type { AppUserResponse } from '@/types/people';
import type { ProjectMemberResponse, ProjectTeamMemberResponse } from '@/types/projects';
import { mapProblemErrorsToFields } from '@/utils/problemErrors';

export interface ProjectMemberModalProps {
  projectId: string;
  projectName: string;
  member?: ProjectTeamMemberResponse | null;
  existingMemberIds: Set<string>;
  users: AppUserResponse[];
  onSaved: (saved: ProjectMemberResponse) => void;
  onClose: () => void;
}

type MemberField = 'userId' | 'role' | 'plannedHoursWeek';

export const ProjectMemberModal: React.FC<ProjectMemberModalProps> = ({
  projectId,
  projectName,
  member,
  existingMemberIds,
  users,
  onSaved,
  onClose,
}) => {
  const isEditing = Boolean(member);

  const candidates = useMemo(
    () => users.filter((u) => u.status === 'ACTIVE' && !existingMemberIds.has(u.id)),
    [existingMemberIds, users]
  );

  const [userId, setUserId] = useState(member?.userId ?? candidates[0]?.id ?? '');
  const [role, setRole] = useState(member?.role ?? 'Developer');
  const [plannedHoursWeek, setPlannedHoursWeek] = useState(member?.plannedHoursWeek ?? 8);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<MemberField, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Partial<Record<MemberField, string>> = {};
    if (!isEditing && !userId) nextErrors.userId = 'Select a person.';
    if (!role.trim()) nextErrors.role = 'Enter a role on this project.';
    if (plannedHoursWeek < 1 || plannedHoursWeek > 40) {
      nextErrors.plannedHoursWeek = 'Hours must be between 1 and 40.';
    } else if (!Number.isInteger(plannedHoursWeek)) {
      nextErrors.plannedHoursWeek = 'Enter whole hours.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setIsSaving(true);
    try {
      const saved = member
        ? await projectsApi.updateMember(projectId, member.userId, {
            role: role.trim(),
            plannedHoursWeek,
          })
        : await projectsApi.addMember(projectId, {
            userId,
            role: role.trim(),
            plannedHoursWeek,
          });
      onSaved(saved);
    } catch (err) {
      const mapped = mapProblemErrorsToFields<MemberField>(err);
      setFieldErrors(mapped.fieldErrors);
      setFormError(mapped.formError);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      title={isEditing ? `Edit ${member?.fullName} on ${projectName}` : `Add member to ${projectName}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate>
        {!isEditing && (
          <label className="f">
            <span>Person</span>
            <select name="userId" value={userId} onChange={(e) => setUserId(e.target.value)} required>
              {candidates.length === 0 ? (
                <option value="">No eligible people available</option>
              ) : (
                <>
                  {!userId && <option value="">Select a person</option>}
                  {candidates.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName} · {u.designationCode}
                    </option>
                  ))}
                </>
              )}
            </select>
            {fieldErrors.userId && <small className="bad-t">{fieldErrors.userId}</small>}
          </label>
        )}

        <div className="f2">
          <label className="f">
            <span>Role on project</span>
            <input
              name="role"
              maxLength={100}
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g. Backend developer"
              required
            />
            {fieldErrors.role && <small className="bad-t">{fieldErrors.role}</small>}
          </label>

          <label className="f">
            <span>Planned hours / week</span>
            <input
              name="plannedHoursWeek"
              type="number"
              min={1}
              max={40}
              value={plannedHoursWeek}
              onChange={(e) => setPlannedHoursWeek(Number(e.target.value))}
              required
            />
            {fieldErrors.plannedHoursWeek && (
              <small className="bad-t">{fieldErrors.plannedHoursWeek}</small>
            )}
          </label>
        </div>

        {formError && (
          <p className="err" role="alert">
            {formError}
          </p>
        )}

        <div className="row end" style={{ marginTop: 12 }}>
          <Button onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isSaving || (!isEditing && candidates.length === 0)}
          >
            {isSaving ? 'Saving…' : isEditing ? 'Save changes' : 'Add member'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
