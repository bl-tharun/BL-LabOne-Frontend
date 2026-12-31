import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { locationsApi } from '@/services/api/locationsApi';
import type { LocationResponse } from '@/types/org';
import { mapProblemErrorsToFields } from '@/utils/problemErrors';

export interface LocationFormModalProps {
  location?: LocationResponse | null;
  onSaved: (saved: LocationResponse) => void;
  onClose: () => void;
}

type LocationField = 'code' | 'name' | 'kind';

export const LocationFormModal: React.FC<LocationFormModalProps> = ({
  location,
  onSaved,
  onClose,
}) => {
  const isEditing = Boolean(location);
  const [code, setCode] = useState(location?.code ?? '');
  const [name, setName] = useState(location?.name ?? '');
  const [kind, setKind] = useState(location?.kind ?? '');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<LocationField, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Partial<Record<LocationField, string>> = {};
    const trimmedCode = code.trim().toUpperCase();
    const trimmedName = name.trim();
    if (!trimmedCode) nextErrors.code = 'Enter a short location code.';
    if (!trimmedName) nextErrors.name = 'Enter a location name.';
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setIsSaving(true);
    try {
      const payload = {
        code: trimmedCode,
        name: trimmedName,
        kind: kind.trim() || null,
      };
      const saved = location
        ? await locationsApi.update(location.id, payload)
        : await locationsApi.create(payload);
      onSaved(saved);
    } catch (err) {
      const mapped = mapProblemErrorsToFields<LocationField>(err);
      setFieldErrors(mapped.fieldErrors);
      setFormError(mapped.formError);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal title={isEditing ? `Edit ${location?.name}` : 'Add a location'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="f2">
          <label className="f">
            <span>Short code</span>
            <input
              name="code"
              maxLength={20}
              value={code}
              placeholder="e.g. HYD"
              style={{ textTransform: 'uppercase' }}
              disabled={isSaving}
              onChange={(e) => setCode(e.target.value)}
              required
            />
            {fieldErrors.code && <span className="field-err">{fieldErrors.code}</span>}
          </label>
          <label className="f">
            <span>Name</span>
            <input
              name="name"
              maxLength={120}
              value={name}
              placeholder="e.g. Hyderabad"
              disabled={isSaving}
              onChange={(e) => setName(e.target.value)}
              required
            />
            {fieldErrors.name && <span className="field-err">{fieldErrors.name}</span>}
          </label>
        </div>

        <label className="f">
          <span>What&apos;s here</span>
          <input
            name="kind"
            maxLength={160}
            value={kind}
            placeholder="e.g. University campus, Development hub"
            disabled={isSaving}
            onChange={(e) => setKind(e.target.value)}
          />
          {fieldErrors.kind && <span className="field-err">{fieldErrors.kind}</span>}
        </label>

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
            {isSaving ? 'Saving…' : isEditing ? 'Save changes' : 'Add location'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
