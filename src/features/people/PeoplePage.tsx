import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { NotFoundState } from '@/components/shared/NotFoundState';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { Button, IconButton } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { usePagedList } from '@/hooks/usePagedList';
import { usersApi } from '@/services/api/usersApi';
import type { AppUserResponse, UsersQueryParams } from '@/types/people';
import { canAddPeople, canDeletePerson, canManagePerson, isOrgWideRole } from '@/utils/rolePermissions';
import { PersonFormModal } from './components/PersonFormModal';
import { useOrgLookups } from './hooks/useOrgLookups';

const SKILL_OPTIONS = [
  'Java',
  'Spring Boot',
  'DSA',
  'SQL',
  'Python',
  'React',
  'System Design',
  'Docker',
  'Kafka',
  'Public speaking',
];

type PeopleFilters = Omit<UsersQueryParams, 'page' | 'size' | 'sort' | 'q'>;

export const PeoplePage: React.FC = () => {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const lookups = useOrgLookups();
  const {
    items: people,
    pageMeta,
    q,
    filters,
    isLoading,
    error,
    isNotFound,
    setPage,
    setSize,
    setQ,
    setFilters,
    resetFilters,
    reload,
  } = usePagedList<AppUserResponse, PeopleFilters>(usersApi.list, {
    initialSort: 'fullName,asc',
    initialFilters: { status: 'ACTIVE' },
  });

  const [editing, setEditing] = useState<AppUserResponse | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<AppUserResponse | null>(null);

  if (!currentUser) return null;
  if (isNotFound) return <NotFoundState />;

  const orgWide = isOrgWideRole(currentUser);
  const hasAnyFilter = Boolean(
    q.trim() ||
      filters.locationId ||
      filters.coeLabId ||
      filters.designationCode ||
      filters.skill ||
      filters.status !== 'ACTIVE'
  );

  return (
    <>
      <div className="head">
        <div>
          <h1>{currentUser.designation.rank >= 50 ? 'People' : 'My team'}</h1>
          <p className="sub">
            {orgWide
              ? 'Everyone in the organisation across all locations and CoE labs.'
              : 'People in your CoE lab and reporting scope.'}
          </p>
        </div>
        {canAddPeople(currentUser) && (
          <Button variant="primary" icon="plus" onClick={() => setEditing(null)}>
            Add person
          </Button>
        )}
      </div>

      <div className="row mb">
        <div className="tsw">
          <Icon name="search" />
          <input
            type="search"
            value={q}
            placeholder="Search name or email"
            aria-label="Search people"
            style={{ width: 280 }}
            onChange={(event) => setQ(event.target.value)}
          />
        </div>

        {lookups.locations.length > 1 && (
          <select
            aria-label="Filter by location"
            style={{ maxWidth: 180 }}
            value={filters.locationId ?? ''}
            onChange={(event) =>
              setFilters({ locationId: event.target.value || undefined })
            }
          >
            <option value="">All locations</option>
            {lookups.locations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}
              </option>
            ))}
          </select>
        )}

        {lookups.coeLabs.length > 0 && (
          <select
            aria-label="Filter by CoE lab"
            style={{ maxWidth: 190 }}
            value={filters.coeLabId ?? ''}
            onChange={(event) =>
              setFilters({ coeLabId: event.target.value || undefined })
            }
          >
            <option value="">All CoEs</option>
            {lookups.coeLabs.map((lab) => (
              <option key={lab.id} value={lab.id}>
                {lab.name}
              </option>
            ))}
          </select>
        )}

        <select
          aria-label="Filter by designation"
          style={{ maxWidth: 210 }}
          value={filters.designationCode ?? ''}
          onChange={(event) =>
            setFilters({ designationCode: event.target.value || undefined })
          }
        >
          <option value="">All designations</option>
          {lookups.designations.map((d) => (
            <option key={d.code} value={d.code}>
              {d.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by skill"
          style={{ maxWidth: 160 }}
          value={filters.skill ?? ''}
          onChange={(event) => setFilters({ skill: event.target.value || undefined })}
        >
          <option value="">Any skill</option>
          {SKILL_OPTIONS.map((skill) => (
            <option key={skill} value={skill}>
              {skill}
            </option>
          ))}
        </select>

        {hasAnyFilter && (
          <Button size="small" onClick={resetFilters}>
            Clear filters
          </Button>
        )}
      </div>

      {error && (
        <p className="err mb" role="alert">
          {error.message}
        </p>
      )}

      <section className="panel">
        <p className="note" style={{ margin: '0 0 10px' }}>
          {pageMeta.totalElements}{' '}
          {pageMeta.totalElements === 1 ? 'person' : 'people'}
        </p>
        <div className="scroll">
          <table className="stack">
            <thead>
              <tr>
                <th>Person</th>
                <th>Location</th>
                <th>Reports to</th>
                <th>Skills</th>
                <th className="num">Capacity</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {people.map((person) => {
                const des = lookups.designationMap.get(person.designationCode);
                const loc = person.locationId
                  ? lookups.locationMap.get(person.locationId)
                  : undefined;
                const lab = person.coeLabId ? lookups.coeLabMap.get(person.coeLabId) : undefined;
                const mgr = person.managerId ? lookups.userMap.get(person.managerId) : undefined;
                const targetRank = des?.rank ?? 0;
                const canEdit = canManagePerson(currentUser, person, targetRank);
                const canDel = canDeletePerson(currentUser, person, targetRank);

                return (
                  <tr
                    key={person.id}
                    className="click"
                    tabIndex={0}
                    onClick={() => navigate(`/engineers/${person.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        navigate(`/engineers/${person.id}`);
                      }
                    }}
                  >
                    <td data-label="Person">
                      <b>{person.fullName}</b>
                      <small>{des?.name ?? person.designationCode}</small>
                    </td>
                    <td data-label="Location">
                      {loc?.name ?? '—'}
                      <small>{lab?.name || person.baseCode || ''}</small>
                    </td>
                    <td data-label="Reports to">{mgr?.fullName ?? '—'}</td>
                    <td data-label="Skills">
                      {person.skills.length > 0
                        ? person.skills.slice(0, 3).map((s) => (
                            <span key={s.skillId} className="tag">
                              {s.skillName} · {s.level}
                            </span>
                          ))
                        : '—'}
                    </td>
                    <td data-label="Capacity" className="num">
                      {person.capacityHours ? `${person.capacityHours} h/wk` : '—'}
                    </td>
                    <td className="num nw" onClick={(event) => event.stopPropagation()}>
                      {canEdit && (
                        <IconButton
                          icon="edit"
                          small
                          label={`Edit ${person.fullName}`}
                          onClick={() => setEditing(person)}
                        />
                      )}
                      {canDel && (
                        <IconButton
                          icon="trash"
                          small
                          danger
                          label={`Delete ${person.fullName}`}
                          onClick={() => setDeleting(person)}
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
              {!isLoading && people.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty">
                    No one matches these filters.
                  </td>
                </tr>
              )}
              {isLoading && people.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty">
                    Loading people…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar
          pageMeta={pageMeta}
          isLoading={isLoading}
          onPageChange={setPage}
          onSizeChange={setSize}
        />
      </section>

      {editing !== undefined && (
        <PersonFormModal
          person={editing}
          locations={lookups.locations}
          coeLabs={lookups.coeLabs}
          designations={lookups.designations}
          users={lookups.allUsers}
          onSaved={(saved) => {
            setEditing(undefined);
            reload();
            lookups.reloadLookups();
            showToast(editing ? `${saved.fullName} updated.` : `${saved.fullName} added.`);
          }}
          onClose={() => setEditing(undefined)}
        />
      )}

      {deleting && (
        <ConfirmDeleteModal
          title={`Delete ${deleting.fullName}?`}
          description="People who lead a CoE lab or have open dependencies cannot be deleted. Consider deactivating their account in People and access instead."
          onConfirm={async () => {
            await usersApi.remove(deleting.id);
            reload();
            lookups.reloadLookups();
            showToast(`${deleting.fullName} deleted.`);
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
};
