import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { NotFoundState } from '@/components/shared/NotFoundState';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { Button, IconButton } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { usePagedList } from '@/hooks/usePagedList';
import { coeLabsApi } from '@/services/api/coeLabsApi';
import { locationsApi } from '@/services/api/locationsApi';
import { fetchAllPages } from '@/services/api/fetchAllPages';
import { usersApi } from '@/services/api/usersApi';
import type { CoeLabResponse, LocationResponse } from '@/types/org';
import type { AppUserResponse } from '@/types/people';
import { canManageLocations } from '@/utils/rolePermissions';
import { LocationFormModal } from './components/LocationFormModal';

export const LocationsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const {
    items: locations,
    pageMeta,
    q,
    isLoading,
    error,
    isNotFound,
    setPage,
    setSize,
    setQ,
    reload,
  } = usePagedList<LocationResponse>(locationsApi.list, { initialSort: 'name,asc' });

  const [coeLabs, setCoeLabs] = useState<CoeLabResponse[]>([]);
  const [users, setUsers] = useState<AppUserResponse[]>([]);
  const [editing, setEditing] = useState<LocationResponse | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<LocationResponse | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      coeLabsApi.list({ size: 100 }, controller.signal).catch(() => null),
      fetchAllPages(usersApi.list, { status: 'ACTIVE' }, controller.signal).catch(() => null),
    ]).then(([labsRes, usersRes]) => {
      if (controller.signal.aborted) return;
      if (labsRes) setCoeLabs(labsRes.content);
      if (usersRes) setUsers(usersRes);
    });
    return () => controller.abort();
  }, [pageMeta.totalElements]);

  const labsByLocation = useMemo(() => {
    const map = new Map<string, CoeLabResponse[]>();
    for (const lab of coeLabs) {
      const list = map.get(lab.locationId) ?? [];
      list.push(lab);
      map.set(lab.locationId, list);
    }
    return map;
  }, [coeLabs]);

  const peopleByLocation = useMemo(() => {
    const counts = new Map<string, number>();
    for (const u of users) {
      if (!u.locationId) continue;
      counts.set(u.locationId, (counts.get(u.locationId) ?? 0) + 1);
    }
    return counts;
  }, [users]);

  if (!currentUser) return null;
  if (isNotFound) return <NotFoundState />;

  const canManage = canManageLocations(currentUser);

  return (
    <>
      <div className="head">
        <div>
          <h1>
            {pageMeta.totalElements} location{pageMeta.totalElements === 1 ? '' : 's'} ·{' '}
            {users.length} active people
          </h1>
          <p className="sub">
            Where every engineer and mentor works. Open a location for its CoE labs and people.
          </p>
        </div>
        {canManage && (
          <Button variant="primary" icon="plus" onClick={() => setEditing(null)}>
            Add location
          </Button>
        )}
      </div>

      <div className="row mb" style={{ justifyContent: 'space-between' }}>
        <div className="tsw">
          <Icon name="search" />
          <input
            type="search"
            value={q}
            placeholder="Search locations by code or name"
            aria-label="Search locations"
            onChange={(event) => setQ(event.target.value)}
          />
        </div>
      </div>

      {error && (
        <p className="err mb" role="alert">
          {error.message}
        </p>
      )}

      <section className="panel">
        <div className="scroll">
          <table className="stack">
            <thead>
              <tr>
                <th>Location</th>
                <th>Code</th>
                <th>CoE labs</th>
                <th className="num">People</th>
                {canManage && <th />}
              </tr>
            </thead>
            <tbody>
              {locations.map((loc) => {
                const labs = labsByLocation.get(loc.id) ?? [];
                const peopleCount = peopleByLocation.get(loc.id) ?? 0;
                return (
                  <tr
                    key={loc.id}
                    className="click"
                    tabIndex={0}
                    onClick={() => navigate(`/locations/${loc.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        navigate(`/locations/${loc.id}`);
                      }
                    }}
                  >
                    <td data-label="Location">
                      <b>{loc.name}</b>
                      <small>{loc.kind || '—'}</small>
                    </td>
                    <td data-label="Code">
                      <span className="tag">{loc.code}</span>
                    </td>
                    <td data-label="CoE labs">
                      {labs.length > 0
                        ? labs.map((lab) => (
                            <span key={lab.id} className="tag">
                              {lab.name}
                            </span>
                          ))
                        : '—'}
                    </td>
                    <td data-label="People" className="num">
                      {peopleCount}
                    </td>
                    {canManage && (
                      <td className="num nw" onClick={(event) => event.stopPropagation()}>
                        <IconButton
                          icon="edit"
                          small
                          label={`Edit ${loc.name}`}
                          onClick={() => setEditing(loc)}
                        />
                        <IconButton
                          icon="trash"
                          small
                          danger
                          label={`Delete ${loc.name}`}
                          onClick={() => setDeleting(loc)}
                        />
                      </td>
                    )}
                  </tr>
                );
              })}
              {!isLoading && locations.length === 0 && (
                <tr>
                  <td colSpan={canManage ? 5 : 4} className="empty">
                    {q ? 'No locations match your search.' : 'No locations yet.'}
                  </td>
                </tr>
              )}
              {isLoading && locations.length === 0 && (
                <tr>
                  <td colSpan={canManage ? 5 : 4} className="empty">
                    Loading locations…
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
        <LocationFormModal
          location={editing}
          onSaved={(saved) => {
            setEditing(undefined);
            reload();
            showToast(editing ? `${saved.name} updated.` : `${saved.name} added.`);
          }}
          onClose={() => setEditing(undefined)}
        />
      )}

      {deleting && (
        <ConfirmDeleteModal
          title={`Delete ${deleting.name}?`}
          description="Locations in use by CoE labs or people cannot be deleted. This action is recorded in the audit log."
          onConfirm={async () => {
            await locationsApi.remove(deleting.id);
            reload();
            showToast(`${deleting.name} deleted.`);
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
};
