import React, { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { Button, IconButton } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { TruncatedText } from '@/components/ui/TruncatedText';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { useApiResource } from '@/hooks/useApiResource';
import { usePagedList } from '@/hooks/usePagedList';
import { fetchAllPages } from '@/services/api/fetchAllPages';
import { projectsApi } from '@/services/api/projectsApi';
import { tasksApi } from '@/services/api/tasksApi';
import type { PagedResponse, PageQueryParams } from '@/types/api';
import type { ProjectQueryParams, ProjectResponse } from '@/types/projects';
import type {
  TaskCandidateResponse,
  TaskDetailResponse,
  TaskPriority,
  TaskQueryParams,
  TaskResponse,
  TaskStatus,
} from '@/types/tasks';
import { formatShortDate, istDate } from '@/utils/formatters';
import { isApiError, isConflictError, mapProblemErrorsToFields } from '@/utils/problemErrors';
import { canManageProjectTasks } from '@/utils/rolePermissions';
import { TaskFormModal } from './components/TaskFormModal';
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_BADGE_CLASS,
  TASK_STATUS_LABELS,
} from './utils/taskFormatters';

type AssignField = 'assigneeId' | 'startDate' | 'dueDate' | 'priority' | 'version';

const STATUS_OPTIONS: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'IN_REVIEW', 'DONE'];
const PRIORITY_OPTIONS: TaskPriority[] = ['HIGH', 'MEDIUM', 'LOW'];

interface AssignPanelProps {
  task: TaskResponse;
  onAssigned: (updated: TaskResponse) => void;
  onReload: () => void;
}

/** Step 3. Mounted with a key of task id and version, so the form always starts from that task's values. */
const AssignPanel: React.FC<AssignPanelProps> = ({ task, onAssigned, onReload }) => {
  const { showToast } = useToast();

  const {
    items: candidates,
    q: candidateQ,
    isLoading: candidatesLoading,
    error: candidatesError,
    setQ: setCandidateQ,
  } = usePagedList<TaskCandidateResponse>(
    (params: PageQueryParams, signal?: AbortSignal) =>
      tasksApi.getCandidates(task.id, params, signal),
    { initialSize: 25 }
  );

  const [assigneeId, setAssigneeId] = useState(task.assigneeId ?? '');
  // Kept beside the id: the candidate list is filtered and paged, so it may not hold the chosen person.
  const [assigneeName, setAssigneeName] = useState(task.assigneeName ?? '');
  const pickAssignee = (userId: string) => {
    setAssigneeId(userId);
    const picked = candidates.find((c) => c.userId === userId);
    if (picked) setAssigneeName(picked.fullName);
  };
  const [startDate, setStartDate] = useState(task.startDate || istDate());
  const [dueDate, setDueDate] = useState(task.dueDate);
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [assignFieldErrors, setAssignFieldErrors] = useState<
    Partial<Record<AssignField, string>>
  >({});
  const [assignError, setAssignError] = useState<string | null>(null);
  const [isStaleConflict, setIsStaleConflict] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);

  const handleAssign = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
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
      const updated = await tasksApi.assign(task.id, {
        assigneeId,
        startDate,
        dueDate,
        priority,
        version: task.version,
      });
      onAssigned(updated);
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
    <section className="panel" aria-label="Assign task">
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <h2 style={{ margin: 0 }}>{task.title}</h2>
          <p className="note" style={{ margin: '2px 0 0' }}>
            {task.projectName} Â· {TASK_STATUS_LABELS[task.status]} Â·{' '}
            {task.assigneeName
              ? `Assigned to ${task.assigneeName}`
              : 'Unassigned'}
          </p>
        </div>
        <span className={`badge ${TASK_STATUS_BADGE_CLASS[task.status]}`}>
          {TASK_STATUS_LABELS[task.status]}
        </span>
      </div>

      {task.description && (
        <p style={{ marginTop: 0 }}>{task.description}</p>
      )}

      {task.skills.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          {task.skills.map((s) => (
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
              onChange={(e) => pickAssignee(e.target.value)}
              required
            >
              <option value="">Select an engineer</option>
              {assigneeId && !candidates.some((c) => c.userId === assigneeId) && (
                <option value={assigneeId}>{assigneeName || 'Current assignee'}</option>
              )}
              {candidates.map((c) => (
                <option key={c.userId} value={c.userId}>
                  {c.fullName} Â· {c.designationCode} Â· {c.freeHours} h free
                  {c.projectMember ? ' Â· on project' : ''}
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
                <Button
                  size="small"
                  onClick={() => {
                    setAssignError(null);
                    setIsStaleConflict(false);
                    onReload();
                  }}
                >
                  Reload task
                </Button>
              </div>
            )}
          </div>
        )}

        <div className="row end" style={{ marginBottom: 18 }}>
          <Button type="submit" variant="primary" disabled={isAssigning || isStaleConflict}>
            {isAssigning
              ? 'Assigningâ€¦'
              : task.assigneeId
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
          Ranking candidatesâ€¦
        </p>
      ) : candidatesError ? (
        <p className="err" role="alert" style={{ margin: 0 }}>
          {candidatesError.message}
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
                      ? `Matched skills: ${c.matchedSkills.join(', ')} Â· `
                      : ''}
                    <b>
                      {c.freeHours >= 0
                        ? `${c.freeHours} h/week free`
                        : `${-c.freeHours} h/week over`}
                    </b>{' '}
                    ({c.plannedHoursWeek}/{c.capacityHours} h) Â· {c.openTasks} open task
                    {c.openTasks === 1 ? '' : 's'}
                  </div>
                </div>
                <div style={{ display: 'grid', alignItems: 'center' }}>
                  <Button
                    size="small"
                    variant={picked ? 'primary' : 'default'}
                    onClick={() => pickAssignee(c.userId)}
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
  );
};

interface ProjectWorkProps {
  projectId: string;
  project: ProjectResponse | null;
  initialTaskId: string;
  onTaskSelected: (taskId: string) => void;
}

/** Steps 2 and 3 for one project. Mounted with the project id as key, so nothing carries over. */
const ProjectWork: React.FC<ProjectWorkProps> = ({
  projectId,
  project,
  initialTaskId,
  onTaskSelected,
}) => {
  const { showToast } = useToast();

  const fetchProjectTasks = useCallback(
    (params: TaskQueryParams, signal?: AbortSignal) =>
      tasksApi.listByProject(projectId, params, signal),
    [projectId]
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
    initialFilters: {
      status: undefined,
      unassigned: false,
      overdue: false,
    },
  });

  // A task the user chose is loaded by id: it may not be on the current page or match the filters.
  const [selectedTaskId, setSelectedTaskId] = useState(initialTaskId);
  const {
    data: chosenTask,
    error: chosenTaskError,
    reload: reloadChosenTask,
  } = useApiResource<TaskDetailResponse>(
    selectedTaskId ? `task:${selectedTaskId}` : null,
    (signal) => tasksApi.getById(selectedTaskId, signal)
  );
  // The first task is only a default while nothing was chosen.
  const selectedTask = selectedTaskId
    ? ((chosenTask?.task.id === selectedTaskId ? chosenTask.task : null) ??
      tasks.find((t) => t.id === selectedTaskId) ??
      null)
    : (tasks[0] ?? null);

  // Task create / edit / delete modals
  const [taskModal, setTaskModal] = useState<TaskResponse | null | undefined>(undefined);
  const [deletingTask, setDeletingTask] = useState<TaskResponse | null>(null);

  const selectTask = (taskId: string) => {
    setSelectedTaskId(taskId);
    onTaskSelected(taskId);
  };

  const reloadAll = () => {
    reloadTasks();
    reloadChosenTask();
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <section className="panel">
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
          <div>
            <h2 style={{ margin: 0 }}>
              {project ? `${project.name} Â· tasks` : 'Project tasks'}
            </h2>
            {project && (
              <p className="note" style={{ margin: '2px 0 0' }}>
                Lead {project.leadName} Â· {project.members.length} members
              </p>
            )}
          </div>
          {project && (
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
                    Loading tasksâ€¦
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
                  const isSel = t.id === selectedTask?.id;
                  return (
                    <tr
                      key={t.id}
                      className={`click${isSel ? ' sel' : ''}`}
                      onClick={(e) => {
                        if ((e.target as HTMLElement).closest('button')) return;
                        selectTask(t.id);
                      }}
                    >
                      <td data-label="Task">
                        <button
                          type="button"
                          className="linkbtn"
                          style={{ color: 'inherit', fontWeight: 600, maxWidth: 240 }}
                          aria-current={isSel ? 'true' : undefined}
                          onClick={() => selectTask(t.id)}
                        >
                          <TruncatedText text={t.title} maxWidth={240} />
                        </button>
                        <small>
                          {t.estimateHours} h est Â· {Number(t.loggedHours.toFixed(1))} h logged
                        </small>
                      </td>
                      <td data-label="Assignee">
                        {t.assigneeName || <span className="badge warn">Unassigned</span>}
                      </td>
                      <td data-label="Due" className="nw">
                        {t.overdue ? (
                          <span className="badge bad">Overdue Â· {formatShortDate(t.dueDate)}</span>
                        ) : (
                          formatShortDate(t.dueDate)
                        )}
                      </td>
                      <td data-label="Priority">{TASK_PRIORITY_LABELS[t.priority]}</td>
                      <td data-label="Status">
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

      {selectedTaskId && chosenTaskError && (
        <p className="err" role="alert" style={{ margin: 0 }}>
          {chosenTaskError.message}
        </p>
      )}

      {selectedTask && (
        <AssignPanel
          key={`${selectedTask.id}:${selectedTask.version}`}
          task={selectedTask}
          onAssigned={(updated) => {
            selectTask(updated.id);
            reloadAll();
          }}
          onReload={() => {
            selectTask(selectedTask.id);
            reloadAll();
          }}
        />
      )}

      {taskModal !== undefined && (
        <TaskFormModal
          projectId={projectId}
          projectName={project?.name}
          task={taskModal}
          onReloadRequested={reloadAll}
          onSaved={(saved) => {
            setTaskModal(undefined);
            reloadAll();
            selectTask(saved.id);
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
            if (selectedTaskId === deletingTask.id) selectTask('');
            reloadTasks();
            showToast(`"${deletingTask.title}" deleted.`);
          }}
          onClose={() => setDeletingTask(null)}
        />
      )}
    </div>
  );
};

export const AssignWorkPage: React.FC = () => {
  const { currentUser } = useAuth();
  const isModuleLead = currentUser?.designation.code === 'MODULE_LEAD';

  // The API lists every visible project. Module Leads get only the ones they can manage, as a single page.
  const listProjects = async (
    params: ProjectQueryParams,
    signal?: AbortSignal
  ): Promise<PagedResponse<ProjectResponse>> => {
    if (!currentUser || !isModuleLead) return projectsApi.list(params, signal);
    const all = await fetchAllPages<ProjectResponse, ProjectQueryParams>(
      projectsApi.list,
      params,
      signal
    );
    const content = all.filter((p) => canManageProjectTasks(currentUser, p));
    return {
      content,
      page: { number: 0, size: content.length, totalElements: content.length, totalPages: 1 },
    };
  };
  const [searchParams, setSearchParams] = useSearchParams();

  // Step 1: Projects
  const {
    items: projects,
    pageMeta: projectPageMeta,
    q: projectQ,
    isLoading: projectsLoading,
    error: projectsError,
    setPage: setProjectPage,
    setSize: setProjectSize,
    setQ: setProjectQ,
  } = usePagedList<ProjectResponse, ProjectQueryParams>(listProjects, {
    initialSize: 50,
    initialSort: 'name,asc',
  });

  const [selectedProjectId, setSelectedProjectId] = useState(searchParams.get('projectId') || '');
  const [initialTaskId, setInitialTaskId] = useState(searchParams.get('taskId') || '');
  const effectiveProjectId = selectedProjectId || projects[0]?.id || '';
  // Remembered so that paging or searching the list does not lose the open project.
  const [openProject, setOpenProject] = useState<ProjectResponse | null>(null);
  const selectedProject =
    projects.find((p) => p.id === effectiveProjectId) ??
    (openProject?.id === effectiveProjectId ? openProject : null);
  const keepProjectOpen = () => {
    setSelectedProjectId(effectiveProjectId);
    setOpenProject(selectedProject);
  };

  if (!currentUser) return null;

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
                Loading projectsâ€¦
              </p>
            ) : projectsError ? (
              <p className="err" role="alert" style={{ margin: 12 }}>
                {projectsError.message}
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
                      setOpenProject(p);
                      setInitialTaskId('');
                      setSearchParams({ projectId: p.id }, { replace: true });
                    }}
                  >
                    <span className="pi-t">
                      <b>{p.name}</b>
                      <small>
                        {p.coeLabName || p.type} Â· lead {p.leadName}
                      </small>
                    </span>
                    <span className="pi-n">{p.members.length}</span>
                  </button>
                );
              })
            )}
          </div>
          {!isModuleLead && (
            <PaginationBar
              pageMeta={projectPageMeta}
              isLoading={projectsLoading}
              onPageChange={(page) => {
                keepProjectOpen();
                setProjectPage(page);
              }}
              onSizeChange={(size) => {
                keepProjectOpen();
                setProjectSize(size);
              }}
            />
          )}
        </aside>

        {/* Step 2 & 3: Tasks + Assignment */}
        {effectiveProjectId && (
          <ProjectWork
            key={effectiveProjectId}
            projectId={effectiveProjectId}
            project={selectedProject}
            initialTaskId={initialTaskId}
            onTaskSelected={(taskId) => {
              keepProjectOpen();
              setSearchParams(
                taskId
                  ? { projectId: effectiveProjectId, taskId }
                  : { projectId: effectiveProjectId },
                { replace: true }
              );
            }}
          />
        )}
      </div>
    </>
  );
};
