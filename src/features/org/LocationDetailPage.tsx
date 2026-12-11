import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { NotFoundState } from '@/components/shared/NotFoundState';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { useApiResource } from '@/hooks/useApiResource';
import { usePagedList } from '@/hooks/usePagedList';
import { coeLabsApi } from '@/services/api/coeLabsApi';
import { locationsApi } from '@/services/api/locationsApi';
import { usersApi } from '@/services/api/usersApi';
import type { CoeLabResponse, LocationResponse } from '@/types/org';
import type { AppUserResponse } from '@/types/people';
import { canManageLocations } from '@/utils/rolePermissions';
import { LocationFormModal } from './components/LocationFormModal';

export const LocationDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const {
    data: location,
    setData: setLocation,
    error: loadError,
    isLoading,
    isNotFound,
  } = useApiResource<LocationResponse>(id ? `loc:${id}` : null, (signal) =>
    locationsApi.getById(id!, signal)
  );

  const [labs, setLabs] = useState<CoeLabResponse[]>([]);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    coeLabsApi
      .list({ size: 100 }, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setLabs(res.content.filter((lab) => lab.locationId === id));
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [id]);

  const peopleList = usePagedList<AppUserResponse, { locationId?: string }>(usersApi.list, {
    initialFilters: { locationId: id },
    initialSort: 'fullName,asc',
    enabled: Boolean(id && location),
  });

  if (!currentUser) return null;
  if (isNotFound) {
    return <NotFoundState backTo="/locations" backLabel="Back to locations" />;
  }
  if (isLoading && !location) {
    return (
      <section className="panel">
        <p className="note" style={{ margin: 0 }}>
          Loading location…
        </p>
      </section>
    );
  }
  if (loadError || !location) {
    return (
      <p className="err" role="alert">
        {loadError?.message || 'Could not load location.'}
      </p>
    );
  }

  const canManage = canManageLocations(currentUser);

  return (
    <>
      <div className="head">
        <div>
          <h1>{location.name}</h1>
          <p className="sub">
            {location.code}
            {location.kind ? ` · ${location.kind}` : ''} · {peopleList.pageMeta.totalElements}{' '}
            {peopleList.pageMeta.totalElements === 1 ? 'person' : 'people'}
            {labs.length > 0 ? ` · ${labs.length} CoE lab${labs.length === 1 ? '' : 's'}` : ''}
          </p>
        </div>
        <div className="row">
          <Link to="/locations" className="btn">
            All locations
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
          <span>People based here</span>
        </div>
        <div className="kpi">
          <b>{labs.length}</b>
          <span>CoE labs</span>
        </div>
        <div className="kpi">
          <b>{location.code}</b>
          <span>Location code</span>
        </div>
      </div>

      {labs.length > 0 && (
        <section className="panel mb">
          <h2>CoE labs here</h2>
          <ul className="list">
            {labs.map((lab) => (
              <li key={lab.id} className="row" style={{ justifyContent: 'space-between' }}>
                <span>
                  <Link to={`/labs/${lab.id}`}>{lab.name}</Link>
                  <small>
                    {lab.university} · {lab.code}
                  </small>
                </span>
                <Link to={`/labs/${lab.id}`} className="btn small">
                  Open lab
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="panel">
        <h2>People at {location.name}</h2>
        <div className="scroll">
          <table className="stack">
            <thead>
              <tr>
                <th>Person</th>
                <th>Designation</th>
                <th>Base</th>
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
                  <td data-label="Base">{person.baseCode || '—'}</td>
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
                    No people are based at this location yet.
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
        <LocationFormModal
          location={location}
          onSaved={(saved) => {
            setLocation(saved);
            setEditing(false);
            showToast(`${saved.name} updated.`);
          }}
          onClose={() => setEditing(false)}
        />
      )}

      {deleting && (
        <ConfirmDeleteModal
          title={`Delete ${location.name}?`}
          description="Locations in use by CoE labs or people cannot be deleted."
          onConfirm={async () => {
            await locationsApi.remove(location.id);
            showToast(`${location.name} deleted.`);
            navigate('/locations', { replace: true });
          }}
          onClose={() => setDeleting(false)}
        />
      )}
    </>
  );
};
