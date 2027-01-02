import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/context/auth';
import { projectsApi } from '@/services/api/projectsApi';
import type { CoeLabResponse } from '@/types/org';
import type { AppUserResponse } from '@/types/people';
import type { ProjectResponse, ProjectStatus, ProjectType } from '@/types/projects';
import { istDate } from '@/utils/formatters';
import { isApiError, isConflictError, mapProblemErrorsToFields } from '@/utils/problemErrors';
import { isOrgWideRole } from '@/utils/rolePermissions';
import { PROJECT_STATUS_LABELS, PROJECT_TYPE_LABELS } from '../utils/projectFormatters';

export interface ProjectFormModalProps {
  project?: {
    id: string;
    name: string;
    type: ProjectType;
    coeLabId: string | null;
    coeLabName: string | null;
    leadId: string;
    leadName: string | null;
    status: ProjectStatus;
    startDate: string;
    endDate: string;
    description: string | null;
    version: number;
  } | null;
  coeLabs: CoeLabResponse[];
  users: AppUserResponse[];
  onSaved: (saved: ProjectResponse, leadChanged: boolean) => void;
  onReloadRequested?: () => void;
  onClose: () => void;
}

type ProjectField =
  | 'name'
  | 'type'
  | 'coeLabId'
  | 'leadId'
  | 'leadPlannedHoursWeek'
  | 'status'
  | 'startDate'
  | 'endDate'
  | 'description'
  | 'version';

const PROJECT_TYPES: ProjectType[] = ['INTERNAL', 'CLIENT'];
const PROJECT_STATUSES: ProjectStatus[] = ['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED'];

function addDaysIso(days: number): string {
  return istDate(new Date(Date.now() + days * 86_400_000));
}

export const ProjectFormModal: React.FC<ProjectFormModalProps> = ({
  project,
  coeLabs,
  users,
  onSaved,
  onReloadRequested,
  onClose,
}) => {
  const { currentUser } = useAuth();
  const isEditing = Boolean(project);
  const orgWide = currentUser ? isOrgWideRole(currentUser) : false;

  const availableCoeLabs = useMemo(() => {
    if (orgWide) return coeLabs;
    // The API accepts only the manager's own lab; without one, only a project without a lab.
    return coeLabs.filter((lab) => lab.id === currentUser?.scope.coeLabId);
  }, [coeLabs, currentUser, orgWide]);

  const activeUsers = useMemo(
    () => users.filter((u) => u.status === 'ACTIVE'),
    [users]
  );

  const [name, setName] = useState(project?.name ?? '');
  const [type, setType] = useState<ProjectType>(project?.type ?? 'INTERNAL');
  const [coeLabId, setCoeLabId] = useState<string>(
    project
      ? (project.coeLabId ?? '')
      : orgWide
        ? ''
        : (currentUser?.scope.coeLabId ?? '')
  );
  const [leadId, setLeadId] = useState<string>(
    project?.leadId ?? activeUsers[0]?.id ?? ''
  );
  const [leadPlannedHoursWeek, setLeadPlannedHoursWeek] = useState<number>(8);
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? 'PLANNING');
  const [startDate, setStartDate] = useState(project?.startDate ?? istDate());
  const [endDate, setEndDate] = useState(project?.endDate ?? addDaysIso(90));
  const [description, setDescription] = useState(project?.description ?? '');

  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ProjectField, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isStaleConflict, setIsStaleConflict] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Partial<Record<ProjectField, string>> = {};
    if (!name.trim()) nextErrors.name = 'Enter a project name.';
    if (!leadId) nextErrors.leadId = 'Select a project lead.';
    if (!startDate) nextErrors.startDate = 'Select a start date.';
    if (!endDate) nextErrors.endDate = 'Select an end date.';
    if (startDate && endDate && endDate <= startDate) {
      nextErrors.endDate = 'End date must be after the start date.';
    }
    if (!isEditing && (leadPlannedHoursWeek < 1 || leadPlannedHoursWeek > 40)) {
      nextErrors.leadPlannedHoursWeek = 'Hours must be between 1 and 40.';
    } else if (!isEditing && !Number.isInteger(leadPlannedHoursWeek)) {
      nextErrors.leadPlannedHoursWeek = 'Enter whole hours.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setIsStaleConflict(false);
    setIsSaving(true);
    try {
      const basePayload = {
        name: name.trim(),
        type,
        coeLabId: coeLabId || null,
        leadId,
        status,
        startDate,
        endDate,
        description: description.trim() || null,
      };

      if (project) {
        const saved = await projectsApi.update(project.id, {
          ...basePayload,
          version: project.version,
        });
        onSaved(saved, project.leadId !== leadId);
      } else {
        const saved = await projectsApi.create({
          ...basePayload,
          leadPlannedHoursWeek,
        });
        onSaved(saved, false);
      }
    } catch (err) {
      if (isApiError(err) && isConflictError(err)) {
        const detail = err.message;
        const stale = detail.toLowerCase().includes('changed by someone else');
        setIsStaleConflict(stale);
        setFormError(detail);
        return;
      }
      const mapped = mapProblemErrorsToFields<ProjectField>(err);
      setFieldErrors(mapped.fieldErrors);
      setFormError(mapped.formError);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal title={isEditing ? `Edit ${project?.name}` : 'Add a project'} wide onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="f2">
          <label className="f">
            <span>Project name</span>
            <input
              name="name"
              maxLength={180}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. PayLedger Digital Wallet"
              required
            />
            {fieldErrors.name && <small className="bad-t">{fieldErrors.name}</small>}
          </label>
          <label className="f">
            <span>Type</span>
            <select
              name="type"
              value={type}
              onChange={(e) => setType(e.target.value as ProjectType)}
            >
              {PROJECT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {PROJECT_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
            {fieldErrors.type && <small className="bad-t">{fieldErrors.type}</small>}
          </label>
        </div>

        <div className="f2">
          <label className="f">
            <span>CoE lab</span>
            <select
              name="coeLabId"
              value={coeLabId}
              onChange={(e) => setCoeLabId(e.target.value)}
            >
              {(orgWide || !currentUser?.scope.coeLabId || (project && !project.coeLabId)) && (
                <option value="">No CoE</option>
              )}
              {project?.coeLabId && !availableCoeLabs.some((l) => l.id === project.coeLabId) && (
                <option value={project.coeLabId}>{project.coeLabName ?? 'Current CoE lab'}</option>
              )}
              {availableCoeLabs.map((lab) => (
                <option key={lab.id} value={lab.id}>
                  {lab.name}
                </option>
              ))}
            </select>
            {fieldErrors.coeLabId && <small className="bad-t">{fieldErrors.coeLabId}</small>}
          </label>

          <label className="f">
            <span>Project lead</span>
            <select name="leadId" value={leadId} onChange={(e) => setLeadId(e.target.value)} required>
              {!leadId && <option value="">Select lead</option>}
              {project && !activeUsers.some((u) => u.id === project.leadId) && (
                <option value={project.leadId}>{project.leadName ?? 'Current lead'}</option>
              )}
              {activeUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName} · {u.designationCode}
                </option>
              ))}
            </select>
            {fieldErrors.leadId && <small className="bad-t">{fieldErrors.leadId}</small>}
          </label>

          {!isEditing && (
            <label className="f">
              <span>Lead hours / week</span>
              <input
                name="leadPlannedHoursWeek"
                type="number"
                min={1}
                max={40}
                value={leadPlannedHoursWeek}
                onChange={(e) => setLeadPlannedHoursWeek(Number(e.target.value))}
                required
              />
              {fieldErrors.leadPlannedHoursWeek && (
                <small className="bad-t">{fieldErrors.leadPlannedHoursWeek}</small>
              )}
            </label>
          )}
        </div>

        <div className="f2">
          <label className="f">
            <span>Status</span>
            <select
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
            >
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {PROJECT_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
            {fieldErrors.status && <small className="bad-t">{fieldErrors.status}</small>}
          </label>

          <label className="f">
            <span>Starts</span>
            <input
              name="startDate"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
            {fieldErrors.startDate && <small className="bad-t">{fieldErrors.startDate}</small>}
          </label>

          <label className="f">
            <span>Ends</span>
            <input
              name="endDate"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
            />
            {fieldErrors.endDate && <small className="bad-t">{fieldErrors.endDate}</small>}
          </label>
        </div>

        <label className="f">
          <span>Description</span>
          <textarea
            name="description"
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Scope, goals, or key deliverables"
          />
          {fieldErrors.description && <small className="bad-t">{fieldErrors.description}</small>}
        </label>

        {formError && (
          <div className="err" role="alert" style={{ marginBottom: 12 }}>
            <p style={{ margin: 0 }}>{formError}</p>
            {isStaleConflict && onReloadRequested && (
              <div style={{ marginTop: 8 }}>
                <Button
                  size="small"
                  onClick={() => {
                    onReloadRequested();
                    onClose();
                  }}
                >
                  Reload project
                </Button>
              </div>
            )}
          </div>
        )}

        <div className="row end" style={{ marginTop: 12 }}>
          <Button onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSaving || isStaleConflict}>
            {isSaving ? 'Saving…' : isEditing ? 'Save changes' : 'Add project'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
