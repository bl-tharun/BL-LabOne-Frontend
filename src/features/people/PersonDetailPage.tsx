import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { NotFoundState } from '@/components/shared/NotFoundState';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { useApiResource } from '@/hooks/useApiResource';
import { usersApi } from '@/services/api/usersApi';
import type { AppUserResponse } from '@/types/people';
import { formatExperienceMonths, formatShortDate, getInitials } from '@/utils/formatters';
import { canDeletePerson, canEditUserSkills, canManagePerson } from '@/utils/rolePermissions';
import { PersonFormModal } from './components/PersonFormModal';
import { SkillsModal } from './components/SkillsModal';
import { useOrgLookups } from './hooks/useOrgLookups';

export const PersonDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const lookups = useOrgLookups();
  const {
    data: person,
    setData: setPerson,
    error: loadError,
    isLoading,
    isNotFound,
  } = useApiResource<AppUserResponse>(id ? `user:${id}` : null, (signal) =>
    usersApi.getById(id!, signal)
  );

  const [editing, setEditing] = useState(false);
  const [editingSkills, setEditingSkills] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!currentUser) return null;
  if (isNotFound) {
    return <NotFoundState backTo="/engineers" backLabel="Back to people" />;
  }
  if (isLoading && !person) {
    return (
      <section className="panel">
        <p className="note" style={{ margin: 0 }}>
          Loading profile…
        </p>
      </section>
    );
  }
  if (loadError || !person) {
    return (
      <p className="err" role="alert">
        {loadError?.message || 'Could not load person.'}
      </p>
    );
  }

  const des = lookups.designationMap.get(person.designationCode);
  const loc = person.locationId ? lookups.locationMap.get(person.locationId) : undefined;
  const lab = person.coeLabId ? lookups.coeLabMap.get(person.coeLabId) : undefined;
  const mgr = person.managerId ? lookups.userMap.get(person.managerId) : undefined;
  const targetRank = des?.rank ?? 0;

  const canEdit = canManagePerson(currentUser, person, targetRank);
  const canDel = canDeletePerson(currentUser, person, targetRank);
  const canSkills = canEditUserSkills(currentUser, person.id, targetRank);
  const directReports = lookups.allUsers.filter((u) => u.managerId === person.id);

  return (
    <>
      <div className="head">
        <div className="prof">
          <span className="avatar lg" aria-hidden="true">
            {getInitials(person.fullName)}
          </span>
          <div>
            <h1>{person.fullName}</h1>
            <p className="sub">
              {des?.name ?? person.designationCode} ·{' '}
              {lab ? `${lab.name} (${loc?.name ?? ''})` : loc?.name ?? 'All locations'} ·{' '}
              {person.email}{' '}
              <span className={`badge ${person.status === 'ACTIVE' ? 'ok' : 'dim'}`}>
                {person.status === 'ACTIVE' ? 'Active' : 'Inactive'}
              </span>
            </p>
          </div>
        </div>

        <div className="row">
          <Link to="/engineers" className="btn">
            Back to people
          </Link>
          {canSkills && <Button onClick={() => setEditingSkills(true)}>Edit skills</Button>}
          {canEdit && (
            <Button icon="edit" onClick={() => setEditing(true)}>
              Edit
            </Button>
          )}
          {canDel && (
            <Button icon="trash" onClick={() => setDeleting(true)}>
              Delete
            </Button>
          )}
        </div>
      </div>

      <div className="grid2">
        <section className="panel">
          <h2>Profile</h2>
          <div className="meta" style={{ margin: 0, padding: 0, border: 0 }}>
            <div>
              <span>Designation</span>
              {des?.name ?? person.designationCode}
            </div>
            <div>
              <span>Location</span>
              {loc ? `${loc.name}${loc.kind ? ` · ${loc.kind}` : ''}` : '—'}
            </div>
            <div>
              <span>CoE lab</span>
              {lab ? <Link to={`/labs/${lab.id}`}>{lab.name}</Link> : '—'}
            </div>
            <div>
              <span>Reports to</span>
              {mgr ? <Link to={`/engineers/${mgr.id}`}>{mgr.fullName}</Link> : '—'}
            </div>
            <div>
              <span>Joined</span>
              {formatShortDate(person.joinedOn)}
            </div>
            <div>
              <span>Experience</span>
              {person.totalExpMonths != null
                ? `${formatExperienceMonths(person.totalExpMonths)} total · ${formatExperienceMonths(person.blExpMonths)} at BridgeLabz`
                : '—'}
            </div>
            <div>
              <span>Qualification</span>
              {[person.qualification, person.branch].filter(Boolean).join(', ') || '—'}
            </div>
            <div>
              <span>Base &amp; capacity</span>
              {person.baseCode || '—'}
              {person.capacityHours ? ` · ${person.capacityHours} h/week` : ''}
            </div>
          </div>
        </section>

        <section className="panel">
          <h2>Skills</h2>
          {person.skills.length > 0 ? (
            [...person.skills]
              .sort((a, b) => b.level - a.level)
              .map((s) => (
                <div key={s.skillId} className="skill">
                  <span>{s.skillName}</span>
                  <span className="lvl" role="img" aria-label={`level ${s.level} of 5`}>
                    {[1, 2, 3, 4, 5].map((lvl) => (
                      <i key={lvl} className={lvl <= s.level ? 'on' : undefined} />
                    ))}
                  </span>
                </div>
              ))
          ) : (
            <p className="note">No skills recorded yet.</p>
          )}
          <p className="note">Self-rated from 1 to 5, verified by the reporting manager.</p>
        </section>
      </div>

      {directReports.length > 0 && (
        <section className="panel">
          <h2>Direct reports ({directReports.length})</h2>
          <ul className="list">
            {directReports.map((kid) => (
              <li key={kid.id}>
                <Link to={`/engineers/${kid.id}`}>{kid.fullName}</Link>
                <small>
                  {lookups.designationMap.get(kid.designationCode)?.name ?? kid.designationCode} ·{' '}
                  {kid.email}
                </small>
              </li>
            ))}
          </ul>
        </section>
      )}

      {editing && (
        <PersonFormModal
          person={person}
          locations={lookups.locations}
          coeLabs={lookups.coeLabs}
          designations={lookups.designations}
          users={lookups.allUsers}
          onSaved={(saved) => {
            setPerson(saved);
            setEditing(false);
            lookups.reloadLookups();
            showToast(`${saved.fullName} updated.`);
          }}
          onClose={() => setEditing(false)}
        />
      )}

      {editingSkills && (
        <SkillsModal
          person={person}
          onSaved={(updated) => {
            setPerson(updated);
            setEditingSkills(false);
            showToast('Skills updated.');
          }}
          onClose={() => setEditingSkills(false)}
        />
      )}

      {deleting && (
        <ConfirmDeleteModal
          title={`Delete ${person.fullName}?`}
          description="People who lead a CoE lab or have open dependencies cannot be deleted."
          onConfirm={async () => {
            await usersApi.remove(person.id);
            showToast(`${person.fullName} deleted.`);
            navigate('/engineers', { replace: true });
          }}
          onClose={() => setDeleting(false)}
        />
      )}
    </>
  );
};
