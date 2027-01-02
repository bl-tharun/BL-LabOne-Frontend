import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { NotFoundState } from '@/components/shared/NotFoundState';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { Button, IconButton } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { TruncatedText } from '@/components/ui/TruncatedText';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { useOrgLookups } from '@/features/people/hooks/useOrgLookups';
import { usePagedList } from '@/hooks/usePagedList';
import { projectsApi } from '@/services/api/projectsApi';
import type { ProjectResponse, ProjectStatus } from '@/types/projects';
import { formatShortDate } from '@/utils/formatters';
import { canManageProject, canManageProjects } from '@/utils/rolePermissions';
import { ProjectFormModal } from './components/ProjectFormModal';
import {
  PROJECT_STATUS_BADGE_CLASS,
  PROJECT_STATUS_LABELS,
  PROJECT_TYPE_LABELS,
} from './utils/projectFormatters';

const STATUS_OPTIONS: ProjectStatus[] = ['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED'];

type ProjectFilters = {
  coeLabId?: string;
  status?: ProjectStatus;
  [key: string]: unknown;
};

export const ProjectsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const lookups = useOrgLookups();

  const {
    items: projects,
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
  } = usePagedList<ProjectResponse, ProjectFilters>(projectsApi.list, {
    initialSort: 'name,asc',
    initialFilters: {
      coeLabId: '',
      status: undefined,
    },
  });

  const coeLabId = filters.coeLabId ?? '';
  const status = filters.status ?? '';

  const [editing, setEditing] = useState<ProjectResponse | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<ProjectResponse | null>(null);

  if (!currentUser) return null;
  if (isNotFound) return <NotFoundState />;

  const canManage = canManageProjects(currentUser);
  const hasFilters = Boolean(q || coeLabId || status);

  return (
    <>
      <div className="head">
        <div>
          <h1>{canManage ? 'Projects' : 'My projects'}</h1>
          <p className="sub">
            {pageMeta.totalElements} project{pageMeta.totalElements === 1 ? '' : 's'} in scope.
          </p>
        </div>
        {canManage && (
          <Button variant="primary" onClick={() => setEditing(null)}>
            <Icon name="plus" />
            Add project
          </Button>
        )}
      </div>

      <div className="row mb">
        <div className="tsw">
          <Icon name="search" />
          <input
            type="search"
            placeholder="Search project, CoE, lead or member"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            style={{ width: 300 }}
            aria-label="Search projects"
          />
        </div>

        {lookups.coeLabs.length > 0 && (
          <select
            value={coeLabId}
            onChange={(e) => {
              setFilters((prev) => ({ ...prev, coeLabId: e.target.value }));
            }}
            style={{ maxWidth: 200 }}
            aria-label="Filter by CoE lab"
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
          value={status}
          onChange={(e) => {
            setFilters((prev) => ({
              ...prev,
              status: (e.target.value as ProjectStatus) || undefined,
            }));
          }}
          style={{ maxWidth: 180 }}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {PROJECT_STATUS_LABELS[s]}
            </option>
          ))}
        </select>

        {hasFilters && (
          <Button
            size="small"
            onClick={() => {
              setQ('');
              setFilters({ coeLabId: '', status: undefined });
            }}
          >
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
        <div className="scroll">
          <table className="stack">
            <thead>
              <tr>
                <th>Project</th>
                <th>CoE</th>
                <th>Lead</th>
                <th>Members</th>
                <th className="num">Hours/week</th>
                <th>Dates</th>
                <th>Status</th>
                {canManage && <th />}
              </tr>
            </thead>
            <tbody>
              {isLoading && projects.length === 0 ? (
                <tr>
                  <td colSpan={canManage ? 8 : 7} className="empty">
                    Loading projects…
                  </td>
                </tr>
              ) : projects.length === 0 ? (
                <tr>
                  <td colSpan={canManage ? 8 : 7} className="empty">
                    {hasFilters ? 'No projects match these filters.' : 'No projects yet.'}
                  </td>
                </tr>
              ) : (
                projects.map((p) => (
                  <tr
                    key={p.id}
                    className="click"
                    tabIndex={0}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest('button,a')) return;
                      navigate(`/projects/${p.id}`);
                    }}
                    onKeyDown={(e) => {
                      if ((e.target as HTMLElement).closest('button,a')) return;
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigate(`/projects/${p.id}`);
                      }
                    }}
                  >
                    <td data-label="Project">
                      <TruncatedText as="b" text={p.name} maxWidth={260} />
                      <TruncatedText
                        as="small"
                        text={`${PROJECT_TYPE_LABELS[p.type] ?? p.type}${p.description ? ` · ${p.description}` : ''}`}
                        maxWidth={280}
                      />
                    </td>
                    <td data-label="CoE">{p.coeLabName || '—'}</td>
                    <td data-label="Lead">{p.leadName}</td>
                    <td data-label="Members">
                      {p.members.length > 0
                        ? p.members.map((m) => (
                            <span key={m.userId} className="tag">
                              {m.fullName}
                            </span>
                          ))
                        : '—'}
                    </td>
                    <td data-label="Hours/week" className="num">{p.plannedHoursWeek}</td>
                    <td data-label="Dates" className="nw">
                      {formatShortDate(p.startDate)} to {formatShortDate(p.endDate)}
                    </td>
                    <td data-label="Status">
                      <span className={`badge ${PROJECT_STATUS_BADGE_CLASS[p.status] ?? 'dim'}`}>
                        {PROJECT_STATUS_LABELS[p.status] ?? p.status}
                      </span>
                    </td>
                    {canManage && (
                      <td className="num nw">
                        {canManageProject(currentUser, p, lookups.userMap.has(p.leadId)) && (
                          <>
                            <IconButton
                              icon="edit"
                              label={`Edit ${p.name}`}
                              onClick={() => setEditing(p)}
                            />
                            <IconButton
                              icon="trash"
                              label={`Delete ${p.name}`}
                              data-act="del-project"
                              onClick={() => setDeleting(p)}
                            />
                          </>
                        )}
                      </td>
                    )}
                  </tr>
                ))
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
        <ProjectFormModal
          project={editing}
          coeLabs={lookups.coeLabs}
          users={lookups.allUsers}
          onReloadRequested={reload}
          onSaved={(saved) => {
            setEditing(undefined);
            reload();
            showToast(editing ? `Updated ${saved.name}.` : `${saved.name} added.`);
          }}
          onClose={() => setEditing(undefined)}
        />
      )}

      {deleting && (
        <ConfirmDeleteModal
          title={`Delete ${deleting.name}?`}
          description="Projects with tasks or logged hours cannot be deleted."
          onConfirm={async () => {
            await projectsApi.delete(deleting.id);
            reload();
            showToast(`${deleting.name} deleted.`);
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
};
