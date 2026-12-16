import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { NotFoundState } from '@/components/shared/NotFoundState';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { useOrgLookups } from '@/features/people/hooks/useOrgLookups';
import { useApiResource } from '@/hooks/useApiResource';
import { usePagedList } from '@/hooks/usePagedList';
import { coeLabsApi } from '@/services/api/coeLabsApi';
import { usersApi } from '@/services/api/usersApi';
import type { CoeLabResponse } from '@/types/org';
import type { AppUserResponse } from '@/types/people';
import { canManageCoeLabs } from '@/utils/rolePermissions';
import { CoeLabFormModal } from './components/CoeLabFormModal';

export const CoeLabDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const lookups = useOrgLookups();

  const {
    data: lab,
    setData: setLab,
    error: loadError,
    isLoading,
    isNotFound,
  } = useApiResource<CoeLabResponse>(id ? `lab:${id}` : null, (signal) =>
    coeLabsApi.getById(id!, signal)
  );

  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const peopleList = usePagedList<AppUserResponse, { coeLabId?: string }>(usersApi.list, {
    initialFilters: { coeLabId: id },
    initialSort: 'fullName,asc',
    enabled: Boolean(id && lab),
  });

  if (!currentUser) return null;
  if (isNotFound) {
    return <NotFoundState backTo="/labs" backLabel="Back to CoE labs" />;
  }
  if (isLoading && !lab) {
    return (
      <section className="panel">
        <p className="note" style={{ margin: 0 }}>
          Loading CoE lab…
        </p>
      </section>
    );
  }
  if (loadError || !lab) {
    return (
      <p className="err" role="alert">
        {loadError?.message || 'Could not load CoE lab.'}
      </p>
    );
  }

  const location = lookups.locationMap.get(lab.locationId);
  const headUser = lab.headUserId ? lookups.userMap.get(lab.headUserId) : undefined;
  const canManage = canManageCoeLabs(currentUser);

  return (
    <>
      <div className="head">
        <div>
          <h1>{lab.name}</h1>
          <p className="sub">
            {lab.university} · {location?.name ?? 'Unknown location'} · {lab.code} · lab head{' '}
            {headUser?.fullName ?? 'unassigned'}
          </p>
        </div>
        <div className="row">
          <Link to="/labs" className="btn">
            All CoE labs
          </Link>
          {canManage && (
            <>
              <Button icon="edit" onClick={() => setEditing(true)}>
                Edit
              </Button>
              <Button icon="trash" onClick={() => setDeleting(true)}>
                Delete
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="kpis">
        <div className="kpi hl">
          <b>{peopleList.pageMeta.totalElements}</b>
          <span>People in this lab</span>
        </div>
        <div className="kpi">
          <b>{headUser ? headUser.fullName : 'Unassigned'}</b>
          <span>CoE Lab Head</span>
        </div>
        <div className="kpi">
          <b>{location ? location.name : '—'}</b>
          <span>Location</span>
        </div>
      </div>

      <section className="panel">
        <h2>People in {lab.name}</h2>
        <div className="scroll">
          <table className="stack">
            <thead>
              <tr>
                <th>Person</th>
                <th>Designation</th>
                <th>Capacity</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {peopleList.items.map((person) => (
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
                    <small>{person.email}</small>
                  </td>
                  <td data-label="Designation">{person.designationCode}</td>
                  <td data-label="Capacity">
                    {person.capacityHours ? `${person.capacityHours} h/week` : '—'}
                  </td>
                  <td data-label="Status">
                    <span className={`badge ${person.status === 'ACTIVE' ? 'ok' : 'dim'}`}>
                      {person.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
              {!peopleList.isLoading && peopleList.items.length === 0 && (
                <tr>
                  <td colSpan={4} className="empty">
                    No people are assigned to this CoE lab yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar
          pageMeta={peopleList.pageMeta}
          isLoading={peopleList.isLoading}
          onPageChange={peopleList.setPage}
          onSizeChange={peopleList.setSize}
        />
      </section>

      {editing && (
        <CoeLabFormModal
          lab={lab}
          locations={lookups.locations}
          users={lookups.allUsers}
          onSaved={(saved) => {
            setLab(saved);
            setEditing(false);
            lookups.reloadLookups();
            showToast(`${saved.name} updated.`);
          }}
          onClose={() => setEditing(false)}
        />
      )}

      {deleting && (
        <ConfirmDeleteModal
          title={`Delete ${lab.name}?`}
          description="CoE labs with assigned users or projects cannot be deleted."
          onConfirm={async () => {
            await coeLabsApi.remove(lab.id);
            showToast(`${lab.name} deleted.`);
            navigate('/labs', { replace: true });
          }}
          onClose={() => setDeleting(false)}
        />
      )}
    </>
  );
};
