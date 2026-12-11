import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { coeLabsApi } from '@/services/api/coeLabsApi';
import type { CoeLabResponse, LocationResponse } from '@/types/org';
import type { AppUserResponse } from '@/types/people';
import { mapProblemErrorsToFields } from '@/utils/problemErrors';

export interface CoeLabFormModalProps {
  lab?: CoeLabResponse | null;
  locations: LocationResponse[];
  users: AppUserResponse[];
  onSaved: (saved: CoeLabResponse) => void;
  onClose: () => void;
}

type CoeLabField = 'code' | 'name' | 'university' | 'locationId' | 'headUserId';

export const CoeLabFormModal: React.FC<CoeLabFormModalProps> = ({
  lab,
  locations,
  users,
  onSaved,
  onClose,
}) => {
  const isEditing = Boolean(lab);
  const [code, setCode] = useState(lab?.code ?? '');
  const [name, setName] = useState(lab?.name ?? '');
  const [university, setUniversity] = useState(lab?.university ?? '');
  const [locationId, setLocationId] = useState(lab?.locationId ?? locations[0]?.id ?? '');
  const [headUserId, setHeadUserId] = useState(lab?.headUserId ?? '');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<CoeLabField, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Partial<Record<CoeLabField, string>> = {};
    if (!code.trim()) nextErrors.code = 'Enter a CoE lab code.';
    if (!name.trim()) nextErrors.name = 'Enter a CoE lab name.';
    if (!university.trim()) nextErrors.university = 'Enter the university or partner.';
    if (!locationId) nextErrors.locationId = 'Select a location.';
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setIsSaving(true);
    try {
      const payload = {
        code: code.trim().toUpperCase(),
        name: name.trim(),
        university: university.trim(),
        locationId,
        headUserId: headUserId || null,
      };
      const saved = lab
        ? await coeLabsApi.update(lab.id, payload)
        : await coeLabsApi.create(payload);
      onSaved(saved);
    } catch (err) {
      const mapped = mapProblemErrorsToFields<CoeLabField>(err);
      setFieldErrors(mapped.fieldErrors);
      setFormError(mapped.formError);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal title={isEditing ? `Edit ${lab?.name}` : 'Add a CoE lab'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="f2">
          <label className="f">
            <span>Short code</span>
            <input
              name="code"
              maxLength={40}
              value={code}
              placeholder="e.g. PCCOE-COE"
              style={{ textTransform: 'uppercase' }}
              disabled={isSaving}
              onChange={(e) => setCode(e.target.value)}
            />
            {fieldErrors.code && <span className="field-err">{fieldErrors.code}</span>}
          </label>
          <label className="f">
            <span>Name</span>
            <input
              name="name"
              maxLength={120}
              value={name}
              placeholder="e.g. Pune CoE Lab"
              disabled={isSaving}
              onChange={(e) => setName(e.target.value)}
            />
            {fieldErrors.name && <span className="field-err">{fieldErrors.name}</span>}
          </label>
        </div>

        <label className="f">
          <span>University or partner</span>
          <input
            name="university"
            maxLength={160}
            value={university}
            placeholder="e.g. PCCOE"
            disabled={isSaving}
            onChange={(e) => setUniversity(e.target.value)}
          />
          {fieldErrors.university && <span className="field-err">{fieldErrors.university}</span>}
        </label>

        <div className="f2">
          <label className="f">
            <span>Location</span>
            <select
              name="locationId"
              value={locationId}
              disabled={isSaving}
              onChange={(e) => setLocationId(e.target.value)}
            >
              <option value="">Select location</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} ({loc.code})
                </option>
              ))}
            </select>
            {fieldErrors.locationId && <span className="field-err">{fieldErrors.locationId}</span>}
          </label>

          <label className="f">
            <span>CoE Lab Head</span>
            <select
              name="headUserId"
              value={headUserId}
              disabled={isSaving}
              onChange={(e) => setHeadUserId(e.target.value)}
            >
              <option value="">Not assigned yet</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName} · {u.designationCode}
                </option>
              ))}
            </select>
            {fieldErrors.headUserId && <span className="field-err">{fieldErrors.headUserId}</span>}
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
          <Button type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? 'Saving…' : isEditing ? 'Save changes' : 'Add CoE lab'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
