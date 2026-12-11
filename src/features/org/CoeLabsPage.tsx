import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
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
import { getInitials } from '@/utils/formatters';
import { canManageCoeLabs } from '@/utils/rolePermissions';
import { CoeLabFormModal } from './components/CoeLabFormModal';

export const CoeLabsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const {
    items: labs,
    pageMeta,
    q,
    isLoading,
    error,
    isNotFound,
    setPage,
    setSize,
    setQ,
    reload,
  } = usePagedList<CoeLabResponse>(coeLabsApi.list, { initialSort: 'name,asc' });

  const [locations, setLocations] = useState<LocationResponse[]>([]);
  const [users, setUsers] = useState<AppUserResponse[]>([]);
  const [editing, setEditing] = useState<CoeLabResponse | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<CoeLabResponse | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      locationsApi.list({ size: 100 }, controller.signal).catch(() => null),
      fetchAllPages(usersApi.list, { status: 'ACTIVE' }, controller.signal).catch(() => null),
    ]).then(([locsRes, usersRes]) => {
      if (controller.signal.aborted) return;
      if (locsRes) setLocations(locsRes.content);
      if (usersRes) setUsers(usersRes);
    });
    return () => controller.abort();
  }, [pageMeta.totalElements]);

  const locationMap = useMemo(
    () => new Map(locations.map((l) => [l.id, l])),
    [locations]
  );
  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
  const peopleByLab = useMemo(() => {
    const counts = new Map<string, number>();
    for (const u of users) {
      if (!u.coeLabId) continue;
      counts.set(u.coeLabId, (counts.get(u.coeLabId) ?? 0) + 1);
    }
    return counts;
  }, [users]);

  if (!currentUser) return null;
  if (isNotFound) return <NotFoundState />;

  const canManage = canManageCoeLabs(currentUser);

  return (
    <>
      <div className="head">
        <div>
          <h1>
            {pageMeta.totalElements} CoE lab{pageMeta.totalElements === 1 ? '' : 's'}
          </h1>
          <p className="sub">
            Centres of Excellence across partner universities. Open a lab to inspect its head and
            people.
          </p>
        </div>
        {canManage && (
          <Button variant="primary" icon="plus" onClick={() => setEditing(null)}>
            Add CoE lab
          </Button>
        )}
      </div>

      <div className="row mb">
        <div className="tsw">
          <Icon name="search" />
          <input
            type="search"
            value={q}
            placeholder="Search CoE labs by name, code or university"
            aria-label="Search CoE labs"
            onChange={(event) => setQ(event.target.value)}
          />
        </div>
      </div>

      {error && (
        <p className="err mb" role="alert">
          {error.message}
        </p>
      )}

      {isLoading && labs.length === 0 ? (
        <section className="panel">
          <p className="note" style={{ margin: 0 }}>
            Loading CoE labs…
          </p>
        </section>
      ) : labs.length === 0 ? (
        <section className="panel">
          <p className="empty" style={{ margin: 0 }}>
            {q ? 'No CoE labs match your search.' : 'No CoE labs yet.'}
          </p>
        </section>
      ) : (
        <div className="labs">
          {labs.map((lab) => {
            const loc = locationMap.get(lab.locationId);
            const head = lab.headUserId ? userMap.get(lab.headUserId) : undefined;
            const peopleCount = peopleByLab.get(lab.id) ?? 0;
            return (
              <section key={lab.id} className="panel lab">
                <div
                  className="row"
                  style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}
                >
                  <div>
                    <h2>{lab.name}</h2>
                    <p className="sub" style={{ fontSize: 13 }}>
                      {lab.university} · {loc?.name ?? 'Unknown location'}
                    </p>
                  </div>
                  <div className="row" style={{ gap: 4 }}>
                    <span className="tag">{lab.code}</span>
                    {canManage && (
                      <>
                        <IconButton
                          icon="edit"
                          small
                          label={`Edit ${lab.name}`}
                          onClick={() => setEditing(lab)}
                        />
                        <IconButton
                          icon="trash"
                          small
                          danger
                          label={`Delete ${lab.name}`}
                          onClick={() => setDeleting(lab)}
                        />
                      </>
                    )}
                  </div>
                </div>

                <ul className="people">
                  {head ? (
                    <li>
                      <span className="avatar" aria-hidden="true">
                        {getInitials(head.fullName)}
                      </span>
                      <span>
                        <Link to={`/engineers/${head.id}`}>{head.fullName}</Link>{' '}
                        <span className="note">· {head.designationCode}</span>
                      </span>
                    </li>
                  ) : (
                    <li className="note">No lab head assigned yet.</li>
                  )}
                </ul>

                <div className="stats">
                  <div>
                    <b>{peopleCount}</b>
                    <span>People</span>
                  </div>
                  <div>
                    <b>{loc?.code ?? '—'}</b>
                    <span>Location</span>
                  </div>
                  <div>
                    <b>{head ? 'Assigned' : 'Open'}</b>
                    <span>Lab head</span>
                  </div>
                </div>

                <div className="row">
                  <Link to={`/labs/${lab.id}`} className="btn small primary">
                    Open lab
                  </Link>
                </div>
              </section>
            );
          })}
        </div>
      )}

      <PaginationBar
        pageMeta={pageMeta}
        isLoading={isLoading}
        onPageChange={setPage}
        onSizeChange={setSize}
      />

      {editing !== undefined && (
        <CoeLabFormModal
          lab={editing}
          locations={locations}
          users={users}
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
          description="CoE labs with assigned users or projects cannot be deleted. This action is recorded in the audit log."
          onConfirm={async () => {
            await coeLabsApi.remove(deleting.id);
            reload();
            showToast(`${deleting.name} deleted.`);
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
};
