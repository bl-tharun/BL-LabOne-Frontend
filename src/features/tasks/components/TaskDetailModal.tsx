import React from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useApiResource } from '@/hooks/useApiResource';
import { tasksApi } from '@/services/api/tasksApi';
import type { TaskDetailResponse } from '@/types/tasks';
import { formatShortDate, formatTimestampDate } from '@/utils/formatters';
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_BADGE_CLASS,
  TASK_STATUS_LABELS,
} from '../utils/taskFormatters';

export interface TaskDetailModalProps {
  taskId: string;
  onClose: () => void;
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({ taskId, onClose }) => {
  const { data, error, isLoading } = useApiResource<TaskDetailResponse>(
    `task:${taskId}`,
    (signal) => tasksApi.getById(taskId, signal)
  );

  const task = data?.task;
  const history = data?.history ?? [];

  return (
    <Modal title={task ? task.title : 'Task details'} wide onClose={onClose}>
      {isLoading && !data ? (
        <p className="note" style={{ margin: 0 }}>
          Loading task details…
        </p>
      ) : error || !task ? (
        <p className="err" role="alert">
          {error?.message || 'Could not load task.'}
        </p>
      ) : (
        <>
          <div className="row" style={{ marginBottom: 12 }}>
            <span className={`badge ${TASK_STATUS_BADGE_CLASS[task.status]}`}>
              {TASK_STATUS_LABELS[task.status]}
            </span>
            <span className="tag">{TASK_PRIORITY_LABELS[task.priority]} priority</span>
            <span className="note">{task.projectName}</span>
            {task.overdue && <span className="badge bad">Overdue</span>}
          </div>

          {task.description && <p style={{ marginTop: 0 }}>{task.description}</p>}

          {task.status === 'BLOCKED' && task.blockedReason && (
            <p className="err" style={{ marginTop: 0 }}>
              Blocked: {task.blockedReason}
            </p>
          )}

          <div className="kv" style={{ marginBottom: 16 }}>
            <div>
              <span>Assignee</span>
              <b>{task.assigneeName || 'Unassigned'}</b>
            </div>
            <div>
              <span>Assigned by</span>
              <b>{task.assignedByName || '—'}</b>
            </div>
            <div>
              <span>Start / Due</span>
              <b>
                {formatShortDate(task.startDate)} → {formatShortDate(task.dueDate)}
              </b>
            </div>
            <div>
              <span>Hours logged / estimate</span>
              <b>
                {Number(task.loggedHours.toFixed(1))} / {task.estimateHours} h
              </b>
            </div>
            {task.skills.length > 0 && (
              <div className="wide">
                <span>Skills</span>
                <div>
                  {task.skills.map((s) => (
                    <span key={s} className="tag">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <h3>Status history</h3>
          {history.length === 0 ? (
            <p className="note" style={{ margin: 0 }}>
              No history recorded yet.
            </p>
          ) : (
            <ul className="list">
              {history.map((h, idx) => (
                <li key={`${h.changedAt}-${idx}`}>
                  <b>
                    {h.fromStatus
                      ? `${TASK_STATUS_LABELS[h.fromStatus]} → ${TASK_STATUS_LABELS[h.toStatus]}`
                      : `Created as ${TASK_STATUS_LABELS[h.toStatus]}`}
                  </b>{' '}
                  <span className="badge dim">{h.source}</span>
                  <small>
                    {h.changedByName} · {formatTimestampDate(h.changedAt)}
                    {h.note ? ` · ${h.note}` : ''}
                  </small>
                </li>
              ))}
            </ul>
          )}

          <div className="row end" style={{ marginTop: 16 }}>
            <Button onClick={onClose}>Close</Button>
          </div>
        </>
      )}
    </Modal>
  );
};
