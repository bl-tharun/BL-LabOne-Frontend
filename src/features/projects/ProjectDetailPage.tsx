import React, { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { NotFoundState } from '@/components/shared/NotFoundState';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { Button, IconButton } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { TruncatedText } from '@/components/ui/TruncatedText';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { useOrgLookups } from '@/features/people/hooks/useOrgLookups';
import { TaskDetailModal } from '@/features/tasks/components/TaskDetailModal';
import { TaskFormModal } from '@/features/tasks/components/TaskFormModal';
import { TaskStatusDropdown } from '@/features/tasks/components/TaskStatusDropdown';
import { TASK_PRIORITY_LABELS } from '@/features/tasks/utils/taskFormatters';
import { useApiResource } from '@/hooks/useApiResource';
import { usePagedList } from '@/hooks/usePagedList';
import { projectsApi } from '@/services/api/projectsApi';
import { tasksApi } from '@/services/api/tasksApi';
import type { ProjectDetailResponse, ProjectTeamMemberResponse } from '@/types/projects';
import type { TaskQueryParams, TaskResponse } from '@/types/tasks';
import { formatShortDate } from '@/utils/formatters';
import {
  canManageProject,
  canManageProjects,
  canManageProjectTasks,
} from '@/utils/rolePermissions';
import { ProjectFormModal } from './components/ProjectFormModal';
import { ProjectMemberModal } from './components/ProjectMemberModal';
import {
  PROJECT_STATUS_BADGE_CLASS,
  PROJECT_STATUS_LABELS,
  PROJECT_TYPE_LABELS,
} from './utils/projectFormatters';

export const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const lookups = useOrgLookups();

  const {
    data: project,
    error: loadError,
    isLoading,
    isNotFound,
    reload,
  } = useApiResource<ProjectDetailResponse>(id ? `project:${id}` : null, (signal) =>
    projectsApi.getById(id!, signal)
  );

  const [editingProject, setEditingProject] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);
  const [memberModal, setMemberModal] = useState<ProjectTeamMemberResponse | null | undefined>(
    undefined
  );
  const [removingMember, setRemovingMember] = useState<ProjectTeamMemberResponse | null>(null);
  const [taskModal, setTaskModal] = useState<TaskResponse | null | undefined>(undefined);
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [deletingTask, setDeletingTask] = useState<TaskResponse | null>(null);

  const fetchProjectTasks = useCallback(
    (params: TaskQueryParams, signal?: AbortSignal) => tasksApi.listByProject(id!, params, signal),
    [id]
  );
  const {
    items: projectTasks,
    pageMeta: tasksPageMeta,
    isLoading: tasksLoading,
    error: tasksError,
    setPage: setTasksPage,
    setSize: setTasksSize,
    reload: reloadTasks,
  } = usePagedList<TaskResponse, TaskQueryParams>(fetchProjectTasks, {
    initialSize: 50,
    enabled: Boolean(id),
  });

  const existingMemberIds = useMemo(
    () => new Set((project?.team ?? []).map((m) => m.userId)),
    [project?.team]
  );

  if (!currentUser) return null;
  if (isNotFound) {
    return <NotFoundState backTo="/projects" backLabel="Back to projects" />;
  }
  if (isLoading && !project) {
    return (
      <section className="panel">
        <p className="note" style={{ margin: 0 }}>
          Loading project…
        </p>
      </section>
    );
  }
  if (loadError || !project) {
    return (
      <p className="err" role="alert">
        {loadError?.message || 'Could not load project.'}
      </p>
    );
  }

  const canManage = canManageProject(
    currentUser,
    project,
    lookups.userMap.has(project.leadId)
  );
  const canAssign = canManageProjectTasks(currentUser, {
    leadId: project.leadId,
    members: project.team,
  });
  const { kpis } = project;

  return (
    <>
      <div className="head">
        <div>
          <h1>{project.name}</h1>
          <p className="sub">
            {PROJECT_TYPE_LABELS[project.type] ?? project.type} ·{' '}
            {project.coeLabName || 'No CoE'} · lead {project.leadName} ·{' '}
            {formatShortDate(project.startDate)} to {formatShortDate(project.endDate)} ·{' '}
            <span className={`badge ${PROJECT_STATUS_BADGE_CLASS[project.status] ?? 'dim'}`}>
              {PROJECT_STATUS_LABELS[project.status] ?? project.status}
            </span>
          </p>
          {project.description && <p style={{ margin: '8px 0 0' }}>{project.description}</p>}
        </div>

        {canManage && (
          <div className="row">
            <Button onClick={() => setEditingProject(true)}>
              <Icon name="edit" />
              Edit
            </Button>
            <Button onClick={() => setDeletingProject(true)}>
              <Icon name="trash" />
              Delete
            </Button>
            <Button variant="primary" onClick={() => setMemberModal(null)}>
              <Icon name="plus" />
              Add member
            </Button>
          </div>
        )}
      </div>

      <div className="kpis">
        <div className="kpi hl">
          <b>{kpis.donePercent}%</b>
          <span>
            Tasks done ({kpis.doneTasks} of {kpis.totalTasks})
          </span>
        </div>
        <div className="kpi">
          <b>{kpis.inProgress + kpis.inReview}</b>
          <span>In progress, {kpis.inReview} in review</span>
        </div>
        <div className="kpi">
          <b>{kpis.pending}</b>
          <span>Pending, {kpis.unassigned} unassigned</span>
        </div>
        <div className="kpi">
          <b>{kpis.overdue}</b>
          <span>Overdue, {kpis.blocked} blocked</span>
        </div>
        <div className="kpi">
          <b>{Number(kpis.loggedHours.toFixed(1))} h</b>
          <span>Logged of {Number(kpis.estimateHours.toFixed(1))} h estimated</span>
        </div>
      </div>

      <section className="panel mb">
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
          <h2 style={{ margin: 0 }}>Team</h2>
          <span className="note">
            {project.team.length} member{project.team.length === 1 ? '' : 's'} ·{' '}
            {project.plannedHoursWeek} h/week planned · week of{' '}
            {formatShortDate(project.weekStart)}
          </span>
        </div>

        {project.team.length === 0 ? (
          <p className="note" style={{ margin: 0 }}>
            No members on this project yet.
          </p>
        ) : (
          <div className="scroll">
            <table className="stack">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Location</th>
                  <th>Role on project</th>
                  <th className="num">Planned h/week</th>
                  <th className="num">Logged this week</th>
                  <th className="num">Open tasks</th>
                  {canManage && <th />}
                </tr>
              </thead>
              <tbody>
                {project.team.map((m) => {
                  const locName = m.locationId
                    ? (lookups.locationMap.get(m.locationId)?.name ?? m.locationId)
                    : '—';
                  const desName =
                    lookups.designationMap.get(m.designationCode)?.name ?? m.designationCode;
                  return (
                    <tr key={m.userId}>
                      <td data-label="Member">
                        {canManageProjects(currentUser) ? (
                          <Link to={`/engineers/${m.userId}`}>
                            <b>{m.fullName}</b>
                          </Link>
                        ) : (
                          <b>{m.fullName}</b>
                        )}
                        {m.lead && (
                          <>
                            {' '}
                            <span className="badge ok">Lead</span>
                          </>
                        )}
                        <small>{desName}</small>
                      </td>
                      <td data-label="Location">{locName}</td>
                      <td data-label="Role on project">{m.role}</td>
                      <td data-label="Planned h/week" className="num">{m.plannedHoursWeek}</td>
                      <td data-label="Logged this week" className="num">{Number(m.loggedHoursThisWeek.toFixed(1))}</td>
                      <td data-label="Open tasks" className="num">{m.openTasks}</td>
                      {canManage && (
                        <td className="num nw">
                          <div className="row end" style={{ gap: 6, flexWrap: 'nowrap' }}>
                            <Button
                              size="small"
                              onClick={() => setMemberModal(m)}
                              aria-label={`Edit ${m.fullName}'s role and hours`}
                            >
                              <Icon name="edit" />
                              Edit
                            </Button>
                            {!m.lead && (
                              <Button size="small" onClick={() => setRemovingMember(m)}>
                                Remove
                              </Button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
          <h2 style={{ margin: 0 }}>Tasks</h2>
          {canAssign && (
            <div className="row">
              <Button size="small" onClick={() => setTaskModal(null)}>
                <Icon name="plus" />
                New task
              </Button>
              <Link to={`/assign?projectId=${project.id}`} className="btn small primary">
                <Icon name="assign" />
                Assign work
              </Link>
            </div>
          )}
        </div>

        {tasksError && (
          <p className="err mb" role="alert">
            {tasksError.message}
          </p>
        )}

        {tasksLoading && projectTasks.length === 0 ? (
          <p className="note" style={{ margin: 0 }}>
            Loading tasks…
          </p>
        ) : projectTasks.length === 0 ? (
          !tasksError && (
            <p className="note" style={{ margin: 0 }}>
              No tasks in this project yet.
            </p>
          )
        ) : (
          <div className="scroll">
            <table className="stack">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Assignee</th>
                  <th>Due</th>
                  <th>Priority</th>
                  <th>Progress</th>
                  <th>Status</th>
                  {canAssign && <th />}
                </tr>
              </thead>
              <tbody>
                {projectTasks.map((t) => {
                  const pct = t.estimateHours
                    ? Math.min(100, Math.round((t.loggedHours / t.estimateHours) * 100))
                    : 0;
                  return (
                    <tr key={t.id}>
                      <td data-label="Task">
                        <button
                          type="button"
                          className="linkbtn"
                          style={{ color: 'inherit', fontWeight: 600, maxWidth: 260 }}
                          onClick={() => setDetailTaskId(t.id)}
                        >
                          <TruncatedText text={t.title} maxWidth={260} />
                        </button>
                        {t.description && (
                          <TruncatedText as="small" text={t.description} maxWidth={280} />
                        )}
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
                      <td data-label="Progress">
                        <div className="ubar">
                          <span style={{ width: `${pct}%` }} />
                        </div>
                        <small>
                          {Number(t.loggedHours.toFixed(1))} / {t.estimateHours} h
                        </small>
                      </td>
                      <td data-label="Status">
                        <TaskStatusDropdown
                          task={t}
                          onUpdated={() => {
                            reloadTasks();
                            reload();
                          }}
                        />
                      </td>
                      {canAssign && (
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
                          <Button
                            size="small"
                            onClick={() =>
                              navigate(`/assign?projectId=${project.id}&taskId=${t.id}`)
                            }
                          >
                            {t.assigneeId ? 'Reassign' : 'Assign'}
                          </Button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <PaginationBar
          pageMeta={tasksPageMeta}
          isLoading={tasksLoading}
          onPageChange={setTasksPage}
          onSizeChange={setTasksSize}
        />
      </section>

      {taskModal !== undefined && (
        <TaskFormModal
          projectId={project.id}
          projectName={project.name}
          task={taskModal}
          onReloadRequested={reloadTasks}
          onSaved={(saved) => {
            setTaskModal(undefined);
            reloadTasks();
            reload();
            showToast(taskModal ? `Updated "${saved.title}".` : `Created "${saved.title}".`);
          }}
          onClose={() => setTaskModal(undefined)}
        />
      )}

      {detailTaskId && (
        <TaskDetailModal taskId={detailTaskId} onClose={() => setDetailTaskId(null)} />
      )}

      {deletingTask && (
        <ConfirmDeleteModal
          title={`Delete "${deletingTask.title}"?`}
          description="Tasks with logged hours cannot be deleted."
          onConfirm={async () => {
            await tasksApi.delete(deletingTask.id);
            reloadTasks();
            reload();
            showToast(`"${deletingTask.title}" deleted.`);
          }}
          onClose={() => setDeletingTask(null)}
        />
      )}

      {editingProject && (
        <ProjectFormModal
          project={project}
          coeLabs={lookups.coeLabs}
          users={lookups.allUsers}
          onReloadRequested={reload}
          onSaved={(saved, leadChanged) => {
            setEditingProject(false);
            reload();
            showToast(
              leadChanged
                ? `Updated ${saved.name} and refreshed team roles.`
                : `Updated ${saved.name}.`
            );
          }}
          onClose={() => setEditingProject(false)}
        />
      )}

      {deletingProject && (
        <ConfirmDeleteModal
          title={`Delete ${project.name}?`}
          description="Projects with tasks or logged hours cannot be deleted."
          onConfirm={async () => {
            await projectsApi.delete(project.id);
            showToast(`${project.name} deleted.`);
            navigate('/projects', { replace: true });
          }}
          onClose={() => setDeletingProject(false)}
        />
      )}

      {memberModal !== undefined && (
        <ProjectMemberModal
          projectId={project.id}
          projectName={project.name}
          member={memberModal}
          existingMemberIds={existingMemberIds}
          users={lookups.allUsers}
          onSaved={() => {
            setMemberModal(undefined);
            reload();
            showToast(memberModal ? 'Member updated.' : 'Member added.');
          }}
          onClose={() => setMemberModal(undefined)}
        />
      )}

      {removingMember && (
        <ConfirmDeleteModal
          title={`Remove ${removingMember.fullName} from ${project.name}?`}
          description="Members with open tasks on this project cannot be removed until their tasks are reassigned or closed."
          confirmLabel="Remove"
          onConfirm={async () => {
            await projectsApi.removeMember(project.id, removingMember.userId);
            reload();
            showToast(`${removingMember.fullName} removed from ${project.name}.`);
          }}
          onClose={() => setRemovingMember(null)}
        />
      )}
    </>
  );
};
