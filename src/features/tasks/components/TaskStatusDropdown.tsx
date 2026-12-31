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
const EDIT_BLOCKER_VALUE = '__EDIT_BLOCKER__';

export const TaskStatusDropdown: React.FC<TaskStatusDropdownProps> = ({ task, onUpdated }) => {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const [blockingReason, setBlockingReason] = useState<string | null>(null);
  const [blockError, setBlockError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const allowDone = currentUser ? canCompleteTasks(currentUser) : false;
  const isDone = task.status === 'DONE';
  const isInReview = task.status === 'IN_REVIEW';
  const isBlocked = task.status === 'BLOCKED';
  const options = ALL_STATUSES.filter((s) => s !== 'DONE' || allowDone || isDone);

  // Backend rejects any change from DONE, and rejects leaving IN_REVIEW except to DONE via review/permission.
  const isOptionDisabled = (s: TaskStatus): boolean => {
    if (s === task.status) return false;
    if (isDone) return true;
    if (isInReview) return s !== 'DONE' || !allowDone;
    return false;
  };

  const applyStatus = async (nextStatus: TaskStatus, reason?: string) => {
    setIsUpdating(true);
    try {
      const updated = await tasksApi.updateStatus(task.id, {
        status: nextStatus,
        reason: reason?.trim() || null,
      });
      onUpdated(updated);
      showToast(
        nextStatus === 'BLOCKED' && isBlocked
          ? 'Updated blocker reason.'
          : `Moved to ${TASK_STATUS_LABELS[nextStatus]}.`
      );
      setBlockingReason(null);
    } catch (err) {
      const msg = isApiError(err) ? err.message : 'Could not update task status.';
      if (nextStatus === 'BLOCKED') {
        setBlockError(msg);
      } else {
        showToast(msg);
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
        disabled={isUpdating || isDone || (isInReview && !allowDone)}
        title={
          isDone
            ? 'Done tasks cannot change status.'
            : isInReview && !allowDone
              ? 'In review; only a reviewer can complete or return this task.'
              : undefined
        }
        aria-label={`Status of ${task.title}`}
        onChange={(e) => {
          const next = e.target.value;
          if (next === EDIT_BLOCKER_VALUE || next === 'BLOCKED') {
            setBlockError(null);
            setBlockingReason(task.blockedReason ?? '');
            return;
          }
          const nextStatus = next as TaskStatus;
          if (nextStatus === task.status) return;
          void applyStatus(nextStatus);
        }}
      >
        {options.map((s) => (
          <option
            key={s}
            value={s}
            disabled={isOptionDisabled(s)}
            title={
              isInReview && s !== 'IN_REVIEW' && isOptionDisabled(s)
                ? 'In review tasks can only be accepted to Done or returned via review.'
                : undefined
            }
          >
            {TASK_STATUS_LABELS[s]}
          </option>
        ))}
        {isBlocked && (
          <option value={EDIT_BLOCKER_VALUE}>Edit blocker reason…</option>
        )}
      </select>

      {blockingReason !== null && (
        <Modal
          title={isBlocked ? 'Update blocker reason' : 'What is blocking this task?'}
          onClose={() => setBlockingReason(null)}
        >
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
                {isUpdating ? 'Saving…' : isBlocked ? 'Save reason' : 'Mark blocked'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
};
