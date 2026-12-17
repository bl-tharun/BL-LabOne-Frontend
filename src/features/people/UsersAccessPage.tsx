import React, { useState } from 'react';
import { Link } from 'react-router';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { NotFoundState } from '@/components/shared/NotFoundState';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { Button, IconButton } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { env } from '@/config/env';
import { usePagedList } from '@/hooks/usePagedList';
import { usersApi } from '@/services/api/usersApi';
import type { AppUserResponse, UsersQueryParams, UserStatus } from '@/types/people';
import {
  canDeletePerson,
  canImportTeamSheet,
  canManagePerson,
  canToggleUserStatus,
} from '@/utils/rolePermissions';
import { PersonFormModal } from './components/PersonFormModal';
import { TeamSheetImportModal } from './components/TeamSheetImportModal';
import { useOrgLookups } from './hooks/useOrgLookups';

type AccessFilters = Omit<UsersQueryParams, 'page' | 'size' | 'sort' | 'q'>;

export const UsersAccessPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const lookups = useOrgLookups();

  const {
    items: users,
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
    reload,
  } = usePagedList<AppUserResponse, AccessFilters>(usersApi.list, {
    initialSort: 'fullName,asc',
  });

  const [editing, setEditing] = useState<AppUserResponse | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<AppUserResponse | null>(null);
  const [importing, setImporting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  if (!currentUser) return null;
  if (isNotFound) return <NotFoundState />;

  const handleToggleStatus = async (person: AppUserResponse) => {
    const nextStatus: UserStatus = person.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setTogglingId(person.id);
    try {
      await usersApi.updateStatus(person.id, { status: nextStatus });
      reload();
      lookups.reloadLookups();
      showToast(
        nextStatus === 'ACTIVE'
          ? `${person.fullName} can sign in again.`
          : `${person.fullName} is deactivated and cannot sign in.`
      );
    } catch (err) {
      const msg = (err as { message?: string })?.message || 'Could not update status.';
      showToast(msg);
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <>
      <div className="head">
        <div>
          <h1>People and access</h1>
          <p className="sub">
            Designation sets what someone sees and who they can assign to. CoE lab, location and
            reporting line set their default scope. Only active people can sign in.
          </p>
        </div>
        <div className="row">
          {env.importApiBaseUrl && canImportTeamSheet(currentUser) && (
            <Button icon="upload" onClick={() => setImporting(true)}>
              Import team sheet
            </Button>
          )}
          <Button variant="primary" icon="plus" onClick={() => setEditing(null)}>
            Add person
          </Button>
        </div>
      </div>

      <div className="row mb">
        <div className="tsw">
          <Icon name="search" />
          <input
            type="search"
            value={q}
            placeholder="Search name or email"
            aria-label="Search accounts"
            style={{ width: 290 }}
            onChange={(event) => setQ(event.target.value)}
          />
        </div>

        <select
          aria-label="Filter by account status"
          style={{ maxWidth: 180 }}
          value={filters.status ?? ''}
          onChange={(event) =>
            setFilters({
              status: (event.target.value || undefined) as UserStatus | undefined,
            })
          }
        >
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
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
                <th>Person</th>
                <th>Designation</th>
                <th>Location</th>
                <th>CoE lab</th>
                <th>Reports to</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {users.map((person) => {
                const des = lookups.designationMap.get(person.designationCode);
                const loc = person.locationId
                  ? lookups.locationMap.get(person.locationId)
                  : undefined;
                const lab = person.coeLabId ? lookups.coeLabMap.get(person.coeLabId) : undefined;
                const mgr = person.managerId ? lookups.userMap.get(person.managerId) : undefined;
                const targetRank = des?.rank;
                const isSelf = person.id === currentUser.id;

                return (
                  <tr key={person.id}>
                    <td data-label="Person">
                      <b>
                        <Link to={`/engineers/${person.id}`}>{person.fullName}</Link>
                      </b>
                      <small>{person.email}</small>
                    </td>
                    <td data-label="Designation">{des?.name ?? person.designationCode}</td>
                    <td data-label="Location">{loc?.name ?? '—'}</td>
                    <td data-label="CoE lab">{lab?.name ?? '—'}</td>
                    <td data-label="Reports to">{mgr?.fullName ?? '—'}</td>
                    <td data-label="Status">
                      <span className={`badge ${person.status === 'ACTIVE' ? 'ok' : 'dim'}`}>
                        {person.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="num nw">
                      {canManagePerson(currentUser, person, targetRank) && (
                        <IconButton
                          icon="edit"
                          small
                          label={`Edit ${person.fullName}`}
                          onClick={() => setEditing(person)}
                        />
                      )}
                      {!isSelf && canToggleUserStatus(currentUser, person, targetRank) && (
                        <Button
                          size="small"
                          disabled={togglingId === person.id}
                          onClick={() => void handleToggleStatus(person)}
                        >
                          {togglingId === person.id
                            ? 'Updating…'
                            : person.status === 'ACTIVE'
                              ? 'Deactivate'
                              : 'Activate'}
                        </Button>
                      )}
                      {canDeletePerson(currentUser, person, targetRank) && (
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
              {!isLoading && users.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty">
                    No accounts match your search.
                  </td>
                </tr>
              )}
              {isLoading && users.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty">
                    Loading accounts…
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
          description="To keep their history while stopping sign-in, use Deactivate instead. People with active dependencies cannot be deleted."
          onConfirm={async () => {
            await usersApi.remove(deleting.id);
            reload();
            lookups.reloadLookups();
            showToast(`${deleting.fullName} deleted.`);
          }}
          onClose={() => setDeleting(null)}
        />
      )}

      {importing && (
        <TeamSheetImportModal
          onImported={(result) => {
            reload();
            lookups.reloadLookups();
            showToast(
              `Import complete: ${result.createdCount} created, ${result.updatedCount} updated, ${result.unchangedCount} unchanged, ${result.rejectedCount} rejected.`
            );
          }}
          onClose={() => setImporting(false)}
        />
      )}
    </>
  );
};
