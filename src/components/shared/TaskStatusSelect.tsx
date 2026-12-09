import React from 'react';
import { TASK_STATUS_LABELS } from '@/data/engineerMockData';
import type { TaskStatus } from '@/types/engineer';

interface TaskStatusSelectProps {
  status: TaskStatus;
  title: string;
  onChange: (nextStatus: TaskStatus) => void;
}

const STATUSES: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'IN_REVIEW', 'DONE'];

export const TaskStatusSelect: React.FC<TaskStatusSelectProps> = ({
  status,
  title,
  onChange,
}) => (
  <select
    className="st"
    value={status}
    aria-label={`Status of ${title}`}
    onChange={(e) => onChange(e.target.value as TaskStatus)}
  >
    {STATUSES.map((k) => (
      <option key={k} value={k}>
        {TASK_STATUS_LABELS[k]}
      </option>
    ))}
  </select>
);