import React, { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { Button, IconButton } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { TruncatedText } from '@/components/ui/TruncatedText';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { usePagedList } from '@/hooks/usePagedList';
import { projectsApi } from '@/services/api/projectsApi';
import { tasksApi } from '@/services/api/tasksApi';
import type { PageQueryParams } from '@/types/api';
import type { ProjectQueryParams, ProjectResponse } from '@/types/projects';
import type {
  TaskCandidateResponse,
  TaskPriority,
  TaskQueryParams,
  TaskResponse,
  TaskStatus,
} from '@/types/tasks';
import { formatShortDate } from '@/utils/formatters';
import { isApiError, isConflictError, mapProblemErrorsToFields } from '@/utils/problemErrors';
import { TaskFormModal } from './components/TaskFormModal';
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_BADGE_CLASS,
  TASK_STATUS_LABELS,
} from './utils/taskFormatters';

type AssignField = 'assigneeId' | 'startDate' | 'dueDate' | 'priority' | 'version';

const STATUS_OPTIONS: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'IN_REVIEW', 'DONE'];
const PRIORITY_OPTIONS: TaskPriority[] = ['HIGH', 'MEDIUM', 'LOW'];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export const AssignWorkPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialProjectId = searchParams.get('projectId') || '';
  const initialTaskId = searchParams.get('taskId') || '';

  // Step 1: Projects
  const {
    items: projects,
    q: projectQ,
    isLoading: projectsLoading,
    setQ: setProjectQ,
  } = usePagedList<ProjectResponse, ProjectQueryParams>(projectsApi.list, {
    initialSize: 50,
    initialSort: 'name,asc',
  });

  const [selectedProjectId, setSelectedProjectId] = useState(initialProjectId);
  const effectiveProjectId = selectedProjectId || projects[0]?.id || '';
  const selectedProject = projects.find((p) => p.id === effectiveProjectId) ?? null;

  // Step 2: Project Tasks
  const fetchProjectTasks = useCallback(
    (params: TaskQueryParams, signal?: AbortSignal) =>
      tasksApi.listByProject(effectiveProjectId, params, signal),
    [effectiveProjectId]
  );

  const {
    items: tasks,
    pageMeta: taskPageMeta,
    q: taskQ,
    filters: taskFilters,
    isLoading: tasksLoading,
    error: tasksError,
    setPage: setTaskPage,
    setSize: setTaskSize,
    setQ: setTaskQ,
    setFilters: setTaskFilters,
    reload: reloadTasks,
  } = usePagedList<TaskResponse, TaskQueryParams>(fetchProjectTasks, {
    initialSize: 15,
    enabled: Boolean(effectiveProjectId),
    initialFilters: {
      status: undefined,
      unassigned: false,
      overdue: false,
    },
  });

  const [selectedTaskId, setSelectedTaskId] = useState(initialTaskId);
  const effectiveTaskId =
    tasks.find((t) => t.id === selectedTaskId)?.id ?? tasks[0]?.id ?? '';
  const selectedTask = tasks.find((t) => t.id === effectiveTaskId) ?? null;

  // Step 3: Candidate ranking & assignment form
  const fetchCandidates = useCallback(
    (params: PageQueryParams, signal?: AbortSignal) =>
      tasksApi.getCandidates(effectiveTaskId, params, signal),
    [effectiveTaskId]
  );

  const {
    items: candidates,
    q: candidateQ,
    isLoading: candidatesLoading,
    setQ: setCandidateQ,
  } = usePagedList<TaskCandidateResponse>(fetchCandidates, {
    initialSize: 25,
    enabled: Boolean(effectiveTaskId),
  });

  const [assigneeId, setAssigneeId] = useState('');
  const [startDate, setStartDate] = useState(todayIso());
  const [dueDate, setDueDate] = useState(todayIso());
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [assignFieldErrors, setAssignFieldErrors] = useState<
    Partial<Record<AssignField, string>>
  >({});
  const [assignError, setAssignError] = useState<string | null>(null);
  const [isStaleConflict, setIsStaleConflict] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);

  // Task create / edit / delete modals
  const [taskModal, setTaskModal] = useState<TaskResponse | null | undefined>(undefined);
  const [deletingTask, setDeletingTask] = useState<TaskResponse | null>(null);

  // Sync form defaults when selectedTask changes
  const selectTask = (t: TaskResponse) => {
    setSelectedTaskId(t.id);
    setAssigneeId(t.assigneeId ?? '');
    setStartDate(t.startDate || todayIso());
    setDueDate(t.dueDate || todayIso());
    setPriority(t.priority);
    setAssignFieldErrors({});
    setAssignError(null);
    setIsStaleConflict(false);
    setSearchParams(
      effectiveProjectId ? { projectId: effectiveProjectId, taskId: t.id } : { taskId: t.id },
      { replace: true }
    );
  };

  if (!currentUser) return null;

  const handleAssign = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedTask) return;

    const nextErrors: Partial<Record<AssignField, string>> = {};
    if (!assigneeId) nextErrors.assigneeId = 'Select an engineer to assign.';
    if (!startDate) nextErrors.startDate = 'Select a start date.';
    if (!dueDate) nextErrors.dueDate = 'Select a due date.';
    if (startDate && dueDate && dueDate < startDate) {
      nextErrors.dueDate = 'Due date must be on or after the start date.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setAssignFieldErrors(nextErrors);
      return;
    }

    setAssignFieldErrors({});
    setAssignError(null);
    setIsStaleConflict(false);
    setIsAssigning(true);
    try {
      const updated = await tasksApi.assign(selectedTask.id, {
        assigneeId,
        startDate,
        dueDate,
        priority,
        version: selectedTask.version,
      });
      reloadTasks();
      setPriority(updated.priority);
      setStartDate(updated.startDate || startDate);
      setDueDate(updated.dueDate);
      showToast(`Assigned "${updated.title}" to ${updated.assigneeName}.`);
    } catch (err) {
      if (isApiError(err) && isConflictError(err)) {
        setIsStaleConflict(err.message.toLowerCase().includes('changed by someone else'));
        setAssignError(err.message);
        return;
      }
      const mapped = mapProblemErrorsToFields<AssignField>(err);
      setAssignFieldErrors(mapped.fieldErrors);
      setAssignError(mapped.formError);
    } finally {
      setIsAssigning(false);
    }
  };

  return (
    <>
      <div className="head">
        <div>
          <h1>Assign work</h1>
          <p className="sub">
            Select a project, pick or create a task, and assign it to the best-matching engineer.
          </p>
        </div>
      </div>

      <div className="split">
        {/* Step 1: Project List */}
        <aside className="panel plist-wrap" aria-label="Projects">
          <div className="tsw" style={{ width: '100%' }}>
            <Icon name="search" />
            <input
              type="search"
              placeholder="Search projects"
              value={projectQ}
              onChange={(e) => setProjectQ(e.target.value)}
              style={{ width: '100%' }}
              aria-label="Search projects"
            />
          </div>

          <div className="plist">
            {projectsLoading && projects.length === 0 ? (
              <p className="note" style={{ padding: 12 }}>
                Loading projects…
              </p>
            ) : projects.length === 0 ? (
              <p className="note" style={{ padding: 12 }}>
                No projects in scope.
              </p>
            ) : (
              projects.map((p) => {
                const active = p.id === effectiveProjectId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`pitem${active ? ' on' : ''}`}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => {
                      setSelectedProjectId(p.id);
                      setSelectedTaskId('');
                      setAssignError(null);
                      setSearchParams({ projectId: p.id }, { replace: true });
                    }}
                  >
                    <span className="pi-t">
                      <b>{p.name}</b>
                      <small>
                        {p.coeLabName || p.type} · lead {p.leadName}
                      </small>
                    </span>
                    <span className="pi-n">{p.members.length}</span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Step 2 & 3: Tasks + Assignment */}
        <div style={{ display: 'grid', gap: 16 }}>
          <section className="panel">
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
              <div>
                <h2 style={{ margin: 0 }}>
                  {selectedProject ? `${selectedProject.name} · tasks` : 'Project tasks'}
                </h2>
                {selectedProject && (
                  <p className="note" style={{ margin: '2px 0 0' }}>
                    Lead {selectedProject.leadName} · {selectedProject.members.length} members
                  </p>
                )}
              </div>
              {selectedProject && (
                <Button variant="primary" size="small" onClick={() => setTaskModal(null)}>
                  <Icon name="plus" />
                  New task
                </Button>
              )}
            </div>

            <div className="row mb">
              <div className="tsw">
                <Icon name="search" />
                <input
                  type="search"
                  placeholder="Search tasks"
                  value={taskQ}
                  onChange={(e) => setTaskQ(e.target.value)}
                  style={{ width: 210 }}
                  aria-label="Search project tasks"
                />
              </div>

              <select
                value={taskFilters.status ?? ''}
                onChange={(e) =>
                  setTaskFilters((prev) => ({
                    ...prev,
                    status: (e.target.value as TaskStatus) || undefined,
                  }))
                }
                style={{ maxWidth: 160 }}
                aria-label="Filter by status"
              >
                <option value="">All statuses</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {TASK_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>

              <label className="chip">
                <input
                  type="checkbox"
                  checked={Boolean(taskFilters.unassigned)}
                  onChange={(e) =>
                    setTaskFilters((prev) => ({ ...prev, unassigned: e.target.checked }))
                  }
                />
                Unassigned
              </label>

              <label className="chip">
                <input
                  type="checkbox"
                  checked={Boolean(taskFilters.overdue)}
                  onChange={(e) =>
                    setTaskFilters((prev) => ({ ...prev, overdue: e.target.checked }))
                  }
                />
                Overdue
              </label>
            </div>

            {tasksError && (
              <p className="err mb" role="alert">
                {tasksError.message}
              </p>
            )}

            <div className="scroll">
              <table className="stack">
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Assignee</th>
                    <th>Due</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {tasksLoading && tasks.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="empty">
                        Loading tasks…
                      </td>
                    </tr>
                  ) : tasks.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="empty">
                        No tasks in this project yet. Click &ldquo;New task&rdquo; to add one.
                      </td>
                    </tr>
                  ) : (
                    tasks.map((t) => {
                      const isSel = t.id === effectiveTaskId;
                      return (
                        <tr
                          key={t.id}
                          className={`click${isSel ? ' sel' : ''}`}
                          onClick={(e) => {
                            if ((e.target as HTMLElement).closest('button')) return;
                            selectTask(t);
                          }}
                        >
                          <td>
                            <TruncatedText as="b" text={t.title} maxWidth={240} />
                            <small>
                              {t.estimateHours} h est · {Number(t.loggedHours.toFixed(1))} h logged
                            </small>
                          </td>
                          <td>
                            {t.assigneeName || <span className="badge warn">Unassigned</span>}
                          </td>
                          <td className="nw">
                            {t.overdue ? (
                              <span className="badge bad">Overdue · {formatShortDate(t.dueDate)}</span>
                            ) : (
                              formatShortDate(t.dueDate)
                            )}
                          </td>
                          <td>{TASK_PRIORITY_LABELS[t.priority]}</td>
                          <td>
                            <span className={`badge ${TASK_STATUS_BADGE_CLASS[t.status]}`}>
                              {TASK_STATUS_LABELS[t.status]}
                            </span>
                          </td>
                          <td className="num nw">
                            <IconButton
                              icon="edit"
                              label={`Edit ${t.title}`}
                              onClick={() => setTaskModal(t)}
                            />
                            <IconButton
                              icon="trash"
                              label={`Delete ${t.title}`}
                              onClick={() => setDeletingTask(t)}
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <PaginationBar
              pageMeta={taskPageMeta}
              isLoading={tasksLoading}
              onPageChange={setTaskPage}
              onSizeChange={setTaskSize}
            />
          </section>

          {/* Step 3: Assignment & Best-Match Candidates */}
          {selectedTask && (
            <section className="panel" aria-label="Assign task">
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
                <div>
                  <h2 style={{ margin: 0 }}>{selectedTask.title}</h2>
                  <p className="note" style={{ margin: '2px 0 0' }}>
                    {selectedTask.projectName} · {TASK_STATUS_LABELS[selectedTask.status]} ·{' '}
                    {selectedTask.assigneeName
                      ? `Assigned to ${selectedTask.assigneeName}`
                      : 'Unassigned'}
                  </p>
                </div>
                <span className={`badge ${TASK_STATUS_BADGE_CLASS[selectedTask.status]}`}>
                  {TASK_STATUS_LABELS[selectedTask.status]}
                </span>
              </div>

              {selectedTask.description && (
                <p style={{ marginTop: 0 }}>{selectedTask.description}</p>
              )}

              {selectedTask.skills.length > 0 && (
                <div style={{ marginBottom: 14 }}>
                  {selectedTask.skills.map((s) => (
                    <span key={s} className="tag">
                      {s}
                    </span>
                  ))}
                </div>
              )}

              <form onSubmit={handleAssign} noValidate>
                <div className="f2">
                  <label className="f">
                    <span>Assignee</span>
                    <select
                      name="assigneeId"
                      value={assigneeId}
                      onChange={(e) => setAssigneeId(e.target.value)}
                      required
                    >
                      <option value="">Select an engineer</option>
                      {candidates.map((c) => (
                        <option key={c.userId} value={c.userId}>
                          {c.fullName} · {c.designationCode} · {c.freeHours} h free
                          {c.projectMember ? ' · on project' : ''}
                        </option>
                      ))}
                    </select>
                    {assignFieldErrors.assigneeId && (
                      <small className="bad-t">{assignFieldErrors.assigneeId}</small>
                    )}
                  </label>

                  <label className="f">
                    <span>Priority</span>
                    <select
                      name="priority"
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    >
                      {PRIORITY_OPTIONS.map((p) => (
                        <option key={p} value={p}>
                          {TASK_PRIORITY_LABELS[p]}
                        </option>
                      ))}
                    </select>
                    {assignFieldErrors.priority && (
                      <small className="bad-t">{assignFieldErrors.priority}</small>
                    )}
                  </label>

                  <label className="f">
                    <span>Start date</span>
                    <input
                      name="startDate"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      required
                    />
                    {assignFieldErrors.startDate && (
                      <small className="bad-t">{assignFieldErrors.startDate}</small>
                    )}
                  </label>

                  <label className="f">
                    <span>Due date</span>
                    <input
                      name="dueDate"
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      required
                    />
                    {assignFieldErrors.dueDate && (
                      <small className="bad-t">{assignFieldErrors.dueDate}</small>
                    )}
                  </label>
                </div>

                {assignError && (
                  <div className="err mb" role="alert">
                    <p style={{ margin: 0 }}>{assignError}</p>
                    {isStaleConflict && (
                      <div style={{ marginTop: 8 }}>
                        <Button size="small" onClick={reloadTasks}>
                          Reload task
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                <div className="row end" style={{ marginBottom: 18 }}>
                  <Button type="submit" variant="primary" disabled={isAssigning || isStaleConflict}>
                    {isAssigning
                      ? 'Assigning…'
                      : selectedTask.assigneeId
                        ? 'Reassign task'
                        : 'Assign task'}
                  </Button>
                </div>
              </form>

              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                <h3 style={{ margin: 0 }}>Best-match candidates</h3>
                <div className="tsw">
                  <Icon name="search" />
                  <input
                    type="search"
                    placeholder="Filter candidates"
                    value={candidateQ}
                    onChange={(e) => setCandidateQ(e.target.value)}
                    style={{ width: 200 }}
                    aria-label="Filter candidates"
                  />
                </div>
              </div>

              {candidatesLoading ? (
                <p className="note" style={{ margin: 0 }}>
                  Ranking candidates…
                </p>
              ) : candidates.length === 0 ? (
                <p className="note" style={{ margin: 0 }}>
                  No eligible candidates found in your scope.
                </p>
              ) : (
                <div>
                  {candidates.map((c, idx) => {
                    const picked = c.userId === assigneeId;
                    return (
                      <div key={c.userId} className="cand">
                        <div>
                          <div className="row">
                            <b>{c.fullName}</b>
                            <span className="note">{c.designationName}</span>
                            {idx === 0 && <span className="badge ok">Best match</span>}
                            {c.projectMember ? (
                              <span className="badge info">On project</span>
                            ) : (
                              <span className="badge dim">Joins at 4 h/wk</span>
                            )}
                          </div>
                          <div className="why">
                            {c.matchedSkills.length > 0
                              ? `Matched skills: ${c.matchedSkills.join(', ')} · `
                              : ''}
                            <b>
                              {c.freeHours >= 0
                                ? `${c.freeHours} h/week free`
                                : `${-c.freeHours} h/week over`}
                            </b>{' '}
                            ({c.plannedHoursWeek}/{c.capacityHours} h) · {c.openTasks} open task
                            {c.openTasks === 1 ? '' : 's'}
                          </div>
                        </div>
                        <div style={{ display: 'grid', alignItems: 'center' }}>
                          <Button
                            size="small"
                            variant={picked ? 'primary' : 'default'}
                            onClick={() => setAssigneeId(c.userId)}
                          >
                            {picked ? 'Selected' : 'Select'}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      {taskModal !== undefined && effectiveProjectId && (
        <TaskFormModal
          projectId={effectiveProjectId}
          projectName={selectedProject?.name}
          task={taskModal}
          onReloadRequested={reloadTasks}
          onSaved={(saved) => {
            setTaskModal(undefined);
            reloadTasks();
            selectTask(saved);
            showToast(taskModal ? `Updated "${saved.title}".` : `Created "${saved.title}".`);
          }}
          onClose={() => setTaskModal(undefined)}
        />
      )}

      {deletingTask && (
        <ConfirmDeleteModal
          title={`Delete "${deletingTask.title}"?`}
          description="Tasks with logged hours cannot be deleted."
          onConfirm={async () => {
            await tasksApi.delete(deletingTask.id);
            if (selectedTaskId === deletingTask.id) setSelectedTaskId('');
            reloadTasks();
            showToast(`"${deletingTask.title}" deleted.`);
          }}
          onClose={() => setDeletingTask(null)}
        />
      )}
    </>
  );
};
