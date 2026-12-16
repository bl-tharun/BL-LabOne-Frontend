import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/context/auth';
import { usersApi } from '@/services/api/usersApi';
import type { CoeLabResponse, DesignationResponse, LocationResponse } from '@/types/org';
import type { AppUserRequest, AppUserResponse } from '@/types/people';
import { mapProblemErrorsToFields } from '@/utils/problemErrors';
import { isOrgWideRole } from '@/utils/rolePermissions';

export interface PersonFormModalProps {
  person?: AppUserResponse | null;
  locations: LocationResponse[];
  coeLabs: CoeLabResponse[];
  designations: DesignationResponse[];
  users: AppUserResponse[];
  onSaved: (saved: AppUserResponse) => void;
  onClose: () => void;
}

type PersonField =
  | 'fullName'
  | 'email'
  | 'designationCode'
  | 'coeLabId'
  | 'locationId'
  | 'baseCode'
  | 'managerId'
  | 'capacityHours'
  | 'qualification'
  | 'branch'
  | 'totalExpMonths'
  | 'blExpMonths'
  | 'joinedOn';

export const PersonFormModal: React.FC<PersonFormModalProps> = ({
  person,
  locations,
  coeLabs,
  designations,
  users,
  onSaved,
  onClose,
}) => {
  const { currentUser } = useAuth();
  const isEditing = Boolean(person);
  const isSelf = Boolean(person && currentUser && person.id === currentUser.id);
  const orgWide = currentUser ? isOrgWideRole(currentUser) : false;

  const allowedDesignations = designations.filter((d) => {
    if (!currentUser || currentUser.designation.code === 'CEO') return true;
    if (isSelf && person?.designationCode === d.code) return true;
    return d.rank < currentUser.designation.rank;
  });

  const allowedCoeLabs = coeLabs.filter(
    (c) => orgWide || !currentUser?.scope.coeLabId || c.id === currentUser.scope.coeLabId
  );
  const allowedLocations = locations.filter(
    (l) => orgWide || !currentUser?.scope.locationId || l.id === currentUser.scope.locationId
  );

  const [fullName, setFullName] = useState(person?.fullName ?? '');
  const [email, setEmail] = useState(person?.email ?? '');
  const [designationCode, setDesignationCode] = useState(
    person?.designationCode ?? allowedDesignations.at(-1)?.code ?? 'SE'
  );
  const [coeLabId, setCoeLabId] = useState(
    person?.coeLabId ?? (!orgWide ? currentUser?.scope.coeLabId ?? '' : '')
  );
  const [locationId, setLocationId] = useState(
    person?.locationId ?? (!orgWide ? currentUser?.scope.locationId ?? '' : '')
  );
  const [baseCode, setBaseCode] = useState(person?.baseCode ?? '');
  const [managerId, setManagerId] = useState(person?.managerId ?? '');
  const [capacityHours, setCapacityHours] = useState(
    person ? (person.capacityHours != null ? String(person.capacityHours) : '') : '40'
  );
  const [qualification, setQualification] = useState(person?.qualification ?? '');
  const [branch, setBranch] = useState(person?.branch ?? '');
  const [totalExpMonths, setTotalExpMonths] = useState(
    person?.totalExpMonths != null ? String(person.totalExpMonths) : ''
  );
  const [blExpMonths, setBlExpMonths] = useState(
    person?.blExpMonths != null ? String(person.blExpMonths) : ''
  );
  const [joinedOn, setJoinedOn] = useState(person?.joinedOn ?? '');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<PersonField, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleCoeChange = (nextCoeId: string) => {
    setCoeLabId(nextCoeId);
    const lab = coeLabs.find((c) => c.id === nextCoeId);
    if (lab) {
      setLocationId(lab.locationId);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Partial<Record<PersonField, string>> = {};
    if (!fullName.trim()) nextErrors.fullName = 'Enter a full name.';
    if (!email.trim()) nextErrors.email = 'Enter a work email address.';
    if (!designationCode) nextErrors.designationCode = 'Select a designation.';
    const capNum = capacityHours.trim() ? Number(capacityHours) : null;
    if (capNum !== null && (Number.isNaN(capNum) || capNum < 1 || capNum > 60)) {
      nextErrors.capacityHours = 'Capacity must be between 1 and 60 hours.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setIsSaving(true);

    const payload: AppUserRequest = {
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      designationCode,
      coeLabId: coeLabId || null,
      locationId: locationId || null,
      baseCode: baseCode.trim() || null,
      managerId: managerId || null,
      capacityHours: capNum,
      qualification: qualification.trim() || null,
      branch: branch.trim() || null,
      totalExpMonths: totalExpMonths.trim() ? Number(totalExpMonths) : null,
      blExpMonths: blExpMonths.trim() ? Number(blExpMonths) : null,
      joinedOn: joinedOn || null,
    };

    try {
      const saved = person
        ? await usersApi.update(person.id, payload)
        : await usersApi.create(payload);
      onSaved(saved);
    } catch (err) {
      const mapped = mapProblemErrorsToFields<PersonField>(err);
      setFieldErrors(mapped.fieldErrors);
      setFormError(mapped.formError);
    } finally {
      setIsSaving(false);
    }
  };

  const managerOptions = users.filter((u) => !person || u.id !== person.id);

  return (
    <Modal title={isEditing ? `Edit ${person?.fullName}` : 'Add a person'} wide onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="f2">
          <label className="f">
            <span>Full name</span>
            <input
              name="fullName"
              maxLength={160}
              value={fullName}
              disabled={isSaving}
              onChange={(e) => setFullName(e.target.value)}
            />
            {fieldErrors.fullName && <span className="field-err">{fieldErrors.fullName}</span>}
          </label>
          <label className="f">
            <span>Work email</span>
            <input
              name="email"
              type="email"
              maxLength={254}
              placeholder="name@bridgelabz.com"
              value={email}
              disabled={isSaving}
              onChange={(e) => setEmail(e.target.value)}
            />
            {fieldErrors.email && <span className="field-err">{fieldErrors.email}</span>}
          </label>
        </div>

        <div className="f2">
          <label className="f">
            <span>Designation</span>
            <select
              name="designationCode"
              value={designationCode}
              disabled={isSaving || isSelf}
              onChange={(e) => setDesignationCode(e.target.value)}
            >
              {allowedDesignations.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.name}
                </option>
              ))}
            </select>
            {fieldErrors.designationCode && (
              <span className="field-err">{fieldErrors.designationCode}</span>
            )}
          </label>

          <label className="f">
            <span>CoE lab</span>
            <select
              name="coeLabId"
              value={coeLabId}
              disabled={isSaving}
              onChange={(e) => handleCoeChange(e.target.value)}
            >
              {orgWide && <option value="">No CoE</option>}
              {allowedCoeLabs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {fieldErrors.coeLabId && <span className="field-err">{fieldErrors.coeLabId}</span>}
          </label>

          <label className="f">
            <span>Location</span>
            <select
              name="locationId"
              value={locationId}
              disabled={isSaving}
              onChange={(e) => setLocationId(e.target.value)}
            >
              {orgWide && <option value="">All / none</option>}
              {allowedLocations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            {fieldErrors.locationId && <span className="field-err">{fieldErrors.locationId}</span>}
          </label>
        </div>

        <div className="f2">
          <label className="f">
            <span>Reports to</span>
            <select
              name="managerId"
              value={managerId}
              disabled={isSaving}
              onChange={(e) => setManagerId(e.target.value)}
            >
              <option value="">No one</option>
              {managerOptions.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName} · {u.designationCode}
                </option>
              ))}
            </select>
            {fieldErrors.managerId && <span className="field-err">{fieldErrors.managerId}</span>}
          </label>

          <label className="f">
            <span>Base code</span>
            <input
              name="baseCode"
              maxLength={40}
              placeholder="e.g. SRM-CoE, BLR-LAB"
              value={baseCode}
              disabled={isSaving}
              onChange={(e) => setBaseCode(e.target.value)}
            />
            {fieldErrors.baseCode && <span className="field-err">{fieldErrors.baseCode}</span>}
          </label>

          <label className="f">
            <span>Capacity (hours/week)</span>
            <input
              name="capacityHours"
              type="number"
              min={1}
              max={60}
              value={capacityHours}
              disabled={isSaving}
              onChange={(e) => setCapacityHours(e.target.value)}
            />
            {fieldErrors.capacityHours && (
              <span className="field-err">{fieldErrors.capacityHours}</span>
            )}
          </label>
        </div>

        <details className="note" style={{ marginBottom: 14 }}>
          <summary>Qualification, experience and joining date</summary>
          <div className="f2" style={{ marginTop: 12 }}>
            <label className="f">
              <span>Qualification</span>
              <input
                name="qualification"
                maxLength={160}
                placeholder="e.g. BE/BTech"
                value={qualification}
                disabled={isSaving}
                onChange={(e) => setQualification(e.target.value)}
              />
              {fieldErrors.qualification && (
                <span className="field-err">{fieldErrors.qualification}</span>
              )}
            </label>
            <label className="f">
              <span>Branch</span>
              <input
                name="branch"
                maxLength={160}
                placeholder="e.g. Computer Science"
                value={branch}
                disabled={isSaving}
                onChange={(e) => setBranch(e.target.value)}
              />
              {fieldErrors.branch && <span className="field-err">{fieldErrors.branch}</span>}
            </label>
            <label className="f">
              <span>Total experience (months)</span>
              <input
                name="totalExpMonths"
                type="number"
                min={0}
                value={totalExpMonths}
                disabled={isSaving}
                onChange={(e) => setTotalExpMonths(e.target.value)}
              />
              {fieldErrors.totalExpMonths && (
                <span className="field-err">{fieldErrors.totalExpMonths}</span>
              )}
            </label>
            <label className="f">
              <span>BridgeLabz experience (months)</span>
              <input
                name="blExpMonths"
                type="number"
                min={0}
                value={blExpMonths}
                disabled={isSaving}
                onChange={(e) => setBlExpMonths(e.target.value)}
              />
              {fieldErrors.blExpMonths && (
                <span className="field-err">{fieldErrors.blExpMonths}</span>
              )}
            </label>
            <label className="f">
              <span>Joined on</span>
              <input
                name="joinedOn"
                type="date"
                value={joinedOn}
                disabled={isSaving}
                onChange={(e) => setJoinedOn(e.target.value)}
              />
              {fieldErrors.joinedOn && <span className="field-err">{fieldErrors.joinedOn}</span>}
            </label>
          </div>
        </details>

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
            {isSaving ? 'Saving…' : isEditing ? 'Save changes' : 'Add person'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
