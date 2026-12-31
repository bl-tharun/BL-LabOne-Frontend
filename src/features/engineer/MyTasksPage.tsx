import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { NotFoundState } from '@/components/shared/NotFoundState';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { Button, IconButton } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { TaskDetailModal } from '@/features/tasks/components/TaskDetailModal';
import { TaskFormModal } from '@/features/tasks/components/TaskFormModal';
import { TaskStatusDropdown } from '@/features/tasks/components/TaskStatusDropdown';
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
} from '@/features/tasks/utils/taskFormatters';
import { usePagedList } from '@/hooks/usePagedList';
import { fetchAllPages } from '@/services/api/fetchAllPages';
import { projectsApi } from '@/services/api/projectsApi';
import { tasksApi } from '@/services/api/tasksApi';
import { usersApi } from '@/services/api/usersApi';
import type { AppUserResponse, UsersQueryParams } from '@/types/people';
import type { ProjectQueryParams, ProjectResponse } from '@/types/projects';
import type { TaskQueryParams, TaskResponse, TaskStatus } from '@/types/tasks';
import { formatShortDate } from '@/utils/formatters';
import { canAssignTasks, canManageProjectTasks } from '@/utils/rolePermissions';

const ALL_STATUSES: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'IN_REVIEW', 'DONE'];

export const MyTasksPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [assignees, setAssignees] = useState<AppUserResponse[]>([]);
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);

  const canAssign = currentUser ? canAssignTasks(currentUser) : false;

  const {
    items: tasks,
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
  } = usePagedList<TaskResponse, TaskQueryParams>(tasksApi.listAll, {
    initialSize: 50,
    initialFilters: {
      projectId: undefined,
      assigneeId: undefined,
      status: undefined,
      overdue: false,
      unassigned: false,
    },
  });

  useEffect(() => {
    const controller = new AbortController();
    fetchAllPages<ProjectResponse, ProjectQueryParams>(
      projectsApi.list,
      { sort: 'name,asc' },
      controller.signal
    )
      .then((all) => {
        if (!controller.signal.aborted) setProjects(all);
      })
      .catch(() => undefined);

    if (canAssign) {
      fetchAllPages<AppUserResponse, UsersQueryParams>(
        usersApi.list,
        { sort: 'fullName,asc' },
        controller.signal
      )
        .then((all) => {
          if (!controller.signal.aborted) setAssignees(all);
        })
        .catch(() => undefined);
    }

    return () => controller.abort();
  }, [canAssign]);

  if (!currentUser) return null;
  if (isNotFound) return <NotFoundState />;

  const isModuleLead = currentUser.designation.code === 'MODULE_LEAD';
  const manageableIds = new Set(
    projects.filter((p) => canManageProjectTasks(currentUser, p)).map((p) => p.id)
  );
  const canManageTask = (t: TaskResponse) =>
    canAssign && (!isModuleLead || manageableIds.has(t.projectId));
  const hasFilters = Boolean(
    q ||
      filters.projectId ||
      filters.assigneeId ||
      filters.status ||
      filters.overdue ||
      filters.unassigned
  );

  return (
    <>
      <div className="head">
        <div>
          <h1>{isModuleLead ? 'Team tasks' : canAssign ? 'Tasks' : 'My tasks'}</h1>
          <p className="sub">
            {pageMeta.totalElements} task{pageMeta.totalElements === 1 ? '' : 's'} in scope.
          </p>
        </div>
        {canAssign && (
          <Link to="/assign" className="btn primary">
            <Icon name="assign" />
            Assign work
          </Link>
        )}
      </div>

      <div className="row mb" style={{ justifyContent: 'space-between' }}>
        <div className="chips" role="tablist" aria-label="Task view">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'board'}
            className={`chip${viewMode === 'board' ? ' on' : ''}`}
            onClick={() => setViewMode('board')}
          >
            Board
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'list'}
            className={`chip${viewMode === 'list' ? ' on' : ''}`}
            onClick={() => setViewMode('list')}
          >
            List
          </button>
        </div>

        <div className="row">
          <div className="tsw">
            <Icon name="search" />
            <input
              type="search"
              placeholder="Search task, project or assignee"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              style={{ width: 250 }}
              aria-label="Search tasks"
            />
          </div>

          {projects.length > 0 && (
            <select
              value={filters.projectId ?? ''}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  projectId: e.target.value || undefined,
                }))
              }
              style={{ maxWidth: 200 }}
              aria-label="Filter by project"
            >
              <option value="">All projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}

          {canAssign && assignees.length > 0 && (
            <select
              value={filters.assigneeId ?? ''}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  assigneeId: e.target.value || undefined,
                }))
              }
              style={{ maxWidth: 200 }}
              aria-label="Filter by assignee"
            >
              <option value="">All assignees</option>
              {assignees.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName}
                </option>
              ))}
            </select>
          )}

          <select
            value={filters.status ?? ''}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                status: (e.target.value as TaskStatus) || undefined,
              }))
            }
            style={{ maxWidth: 160 }}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {TASK_STATUS_LABELS[s]}
              </option>
            ))}
          </select>

          <label className="chip">
            <input
              type="checkbox"
              checked={Boolean(filters.overdue)}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, overdue: e.target.checked }))
              }
            />
            Overdue
          </label>

          {canAssign && (
            <label className="chip">
              <input
                type="checkbox"
                checked={Boolean(filters.unassigned)}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, unassigned: e.target.checked }))
                }
              />
              Unassigned
            </label>
          )}

          {hasFilters && (
            <Button
              size="small"
              onClick={() => {
                setQ('');
                setFilters({
                  projectId: undefined,
                  assigneeId: undefined,
                  status: undefined,
                  overdue: false,
                  unassigned: false,
                });
              }}
            >
              Clear
            </Button>
          )}
        </div>
      </div>

      {error && (
        <p className="err mb" role="alert">
          {error.message}
        </p>
      )}

      {isLoading && tasks.length === 0 ? (
        <section className="panel">
          <p className="note" style={{ margin: 0 }}>
            Loading tasks…
          </p>
        </section>
      ) : viewMode === 'board' ? (
        <div className="board">
          {ALL_STATUSES.map((st) => {
            const col = tasks.filter((t) => t.status === st);
            return (
              <section key={st} className="col" aria-label={TASK_STATUS_LABELS[st]}>
                <h3>
                  <span className={`dot s-${st}`} />
                  {TASK_STATUS_LABELS[st]}
                  <span className="note">{col.length}</span>
                </h3>
                {col.length === 0 ? (
                  <p className="note" style={{ padding: '0 4px' }}>
                    None
                  </p>
                ) : (
                  col.map((t) => (
                    <article key={t.id} className={`card${t.overdue ? ' over' : ''}`}>
                      <button
                        type="button"
                        className="linkbtn"
                        style={{ textAlign: 'left', color: 'inherit', fontWeight: 600 }}
                        onClick={() => setDetailTaskId(t.id)}
                      >
                        {t.title}
                      </button>
                      <small>{t.projectName}</small>
                      <small>
                        {t.assigneeName || <span className="badge warn">Unassigned</span>} ·{' '}
                        {TASK_PRIORITY_LABELS[t.priority]} ·{' '}
                        {t.overdue ? (
                          <span className="bad-t">overdue {formatShortDate(t.dueDate)}</span>
                        ) : (
                          `due ${formatShortDate(t.dueDate)}`
                        )}
                      </small>
                      <small>
                        {Number(t.loggedHours.toFixed(1))} of {t.estimateHours} h logged
                      </small>
                      {t.status === 'BLOCKED' && t.blockedReason && (
                        <small className="bad-t">{t.blockedReason}</small>
                      )}
                      <div className="row" style={{ gap: 6 }}>
                        <TaskStatusDropdown task={t} onUpdated={() => reload()} />
                        {canManageTask(t) && !t.assigneeId && (
                          <Button
                            size="small"
                            onClick={() =>
                              navigate(`/assign?projectId=${t.projectId}&taskId=${t.id}`)
                            }
                          >
                            Assign
                          </Button>
                        )}
                      </div>
                    </article>
                  ))
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <section className="panel">
          <div className="scroll">
            <table className="stack">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Project</th>
                  <th>Assignee</th>
                  <th>Due</th>
                  <th>Priority</th>
                  <th>Hours</th>
                  <th>Status</th>
                  {canAssign && <th />}
                </tr>
              </thead>
              <tbody>
                {tasks.length === 0 ? (
                  <tr>
                    <td colSpan={canAssign ? 8 : 7} className="empty">
                      No tasks match these filters.
                    </td>
                  </tr>
                ) : (
                  tasks.map((t) => (
                    <tr key={t.id}>
                      <td data-label="Task">
                        <button
                          type="button"
                          className="linkbtn"
                          style={{ color: 'inherit', fontWeight: 600 }}
                          onClick={() => setDetailTaskId(t.id)}
                        >
                          {t.title}
                        </button>
                        {t.description && <small>{t.description}</small>}
                      </td>
                      <td data-label="Project">
                        <Link to={`/projects/${t.projectId}`}>{t.projectName}</Link>
                      </td>
                      <td data-label="Assignee">{t.assigneeName || <span className="badge warn">Unassigned</span>}</td>
                      <td data-label="Due" className="nw">
                        {t.overdue ? (
                          <span className="badge bad">Overdue · {formatShortDate(t.dueDate)}</span>
                        ) : (
                          formatShortDate(t.dueDate)
                        )}
                      </td>
                      <td data-label="Priority">{TASK_PRIORITY_LABELS[t.priority]}</td>
                      <td data-label="Hours" className="nw">
                        {Number(t.loggedHours.toFixed(1))} / {t.estimateHours} h
                      </td>
                      <td data-label="Status">
                        <TaskStatusDropdown task={t} onUpdated={() => reload()} />
                      </td>
                      {canAssign && (
                        <td className="num nw">
                          {canManageTask(t) && (
                            <>
                              <IconButton
                                icon="edit"
                                label={`Edit ${t.title}`}
                                onClick={() => setEditingTask(t)}
                              />
                              <Button
                                size="small"
                                onClick={() =>
                                  navigate(`/assign?projectId=${t.projectId}&taskId=${t.id}`)
                                }
                              >
                                {t.assigneeId ? 'Reassign' : 'Assign'}
                              </Button>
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
        </section>
      )}

      <PaginationBar
        pageMeta={pageMeta}
        isLoading={isLoading}
        onPageChange={setPage}
        onSizeChange={setSize}
      />

      {detailTaskId && (
        <TaskDetailModal taskId={detailTaskId} onClose={() => setDetailTaskId(null)} />
      )}

      {editingTask && (
        <TaskFormModal
          projectId={editingTask.projectId}
          projectName={editingTask.projectName}
          task={editingTask}
          onReloadRequested={reload}
          onSaved={(saved) => {
            setEditingTask(null);
            reload();
            showToast(`Updated "${saved.title}".`);
          }}
          onClose={() => setEditingTask(null)}
        />
      )}
    </>
  );
};
