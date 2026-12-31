import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { tasksApi } from '@/services/api/tasksApi';
import type { TaskResponse, TaskStatus } from '@/types/tasks';
import { isApiError } from '@/utils/problemErrors';
import { canCompleteTasks } from '@/utils/rolePermissions';
import { TASK_STATUS_LABELS } from '../utils/taskFormatters';

export interface TaskStatusDropdownProps {
  task: TaskResponse;
  onUpdated: (updated: TaskResponse) => void;
}

const ALL_STATUSES: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'IN_REVIEW', 'DONE'];

export const TaskStatusDropdown: React.FC<TaskStatusDropdownProps> = ({ task, onUpdated }) => {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const [blockingReason, setBlockingReason] = useState<string | null>(null);
  const [blockError, setBlockError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const allowDone = currentUser ? canCompleteTasks(currentUser) : false;
  const options = ALL_STATUSES.filter((s) => s !== 'DONE' || allowDone || task.status === 'DONE');

  const applyStatus = async (nextStatus: TaskStatus, reason?: string) => {
    setIsUpdating(true);
    try {
      const updated = await tasksApi.updateStatus(task.id, {
        status: nextStatus,
        reason: reason?.trim() || null,
      });
      onUpdated(updated);
      showToast(`Moved to ${TASK_STATUS_LABELS[nextStatus]}.`);
      setBlockingReason(null);
    } catch (err) {
      const msg = isApiError(err) ? err.message : 'Could not update task status.';
      if (nextStatus === 'BLOCKED') {
        setBlockError(msg);
      } else {
        showToast(msg, 'error');
      }
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <>
      <select
        className="st"
        value={task.status}
        disabled={isUpdating}
        aria-label={`Status of ${task.title}`}
        onChange={(e) => {
          const next = e.target.value as TaskStatus;
          if (next === task.status) return;
          if (next === 'BLOCKED') {
            setBlockError(null);
            setBlockingReason(task.blockedReason ?? '');
            return;
          }
          void applyStatus(next);
        }}
      >
        {options.map((s) => (
          <option key={s} value={s}>
            {TASK_STATUS_LABELS[s]}
          </option>
        ))}
      </select>

      {blockingReason !== null && (
        <Modal title="What is blocking this task?" onClose={() => setBlockingReason(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!blockingReason.trim()) {
                setBlockError('Enter a reason before marking the task blocked.');
                return;
              }
              void applyStatus('BLOCKED', blockingReason);
            }}
            noValidate
          >
            <p className="note" style={{ marginTop: -6 }}>
              {task.title}
            </p>
            <label className="f">
              <span>Blocker reason</span>
              <textarea
                maxLength={2000}
                value={blockingReason}
                onChange={(e) => setBlockingReason(e.target.value)}
                placeholder="Describe what you are waiting for"
                required
              />
            </label>
            {blockError && (
              <p className="err" role="alert">
                {blockError}
              </p>
            )}
            <div className="row end" style={{ marginTop: 12 }}>
              <Button onClick={() => setBlockingReason(null)} disabled={isUpdating}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={isUpdating}>
                {isUpdating ? 'Saving…' : 'Mark blocked'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
};
