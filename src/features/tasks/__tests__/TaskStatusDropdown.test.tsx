// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TaskResponse } from '@/types/tasks';

const updateStatus = vi.fn();
const showToast = vi.fn();
let currentUser = {
  id: 'u-1',
  designation: { code: 'ENG_LEAD', rank: 60 },
};

vi.mock('@/context/auth', () => ({ useAuth: () => ({ currentUser }) }));
vi.mock('@/context/toast', () => ({ useToast: () => ({ showToast }) }));
vi.mock('@/services/api/tasksApi', () => ({ tasksApi: { updateStatus } }));

const { TaskStatusDropdown } = await import('../components/TaskStatusDropdown');

function makeTask(overrides: Partial<TaskResponse> = {}): TaskResponse {
  return {
    id: 't-1',
    projectId: 'p-1',
    projectName: 'PayLedger',
    title: 'Build API',
    description: null,
    skills: [],
    assigneeId: 'u-2',
    assigneeName: 'Dev',
    assignedBy: 'u-1',
    assignedByName: 'Lead',
    assignedAt: '2026-12-01T00:00:00Z',
    status: 'TODO',
    blockedReason: null,
    priority: 'MEDIUM',
    startDate: '2026-12-01',
    dueDate: '2026-12-10',
    completedOn: null,
    estimateHours: 4,
    loggedHours: 0,
    overdue: false,
    createdBy: 'u-1',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
    version: 1,
    ...overrides,
  };
}

describe('TaskStatusDropdown', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    currentUser = { id: 'u-1', designation: { code: 'ENG_LEAD', rank: 60 } };
  });
  afterEach(cleanup);

  it('disables status changes when the task is DONE', () => {
    render(<TaskStatusDropdown task={makeTask({ status: 'DONE' })} onUpdated={vi.fn()} />);
    const select = screen.getByLabelText('Status of Build API') as HTMLSelectElement;
    expect(select.disabled).toBe(true);
  });

  it('disables invalid transitions from IN_REVIEW for reviewers and disables select for engineers', () => {
    const { rerender } = render(
      <TaskStatusDropdown task={makeTask({ status: 'IN_REVIEW' })} onUpdated={vi.fn()} />
    );
    const select = screen.getByLabelText('Status of Build API') as HTMLSelectElement;
    expect(select.disabled).toBe(false);

    const byValue = new Map(
      [...select.options].map((opt) => [opt.value, opt.disabled])
    );
    expect(byValue.get('TODO')).toBe(true);
    expect(byValue.get('IN_PROGRESS')).toBe(true);
    expect(byValue.get('BLOCKED')).toBe(true);
    expect(byValue.get('IN_REVIEW')).toBe(false);
    expect(byValue.get('DONE')).toBe(false);

    currentUser = { id: 'u-2', designation: { code: 'SOFTWARE_ENGINEER', rank: 20 } };
    rerender(<TaskStatusDropdown task={makeTask({ status: 'IN_REVIEW' })} onUpdated={vi.fn()} />);
    expect((screen.getByLabelText('Status of Build API') as HTMLSelectElement).disabled).toBe(true);
  });

  it('allows updating blocker reason when the task is already BLOCKED', async () => {
    const updatedTask = makeTask({ status: 'BLOCKED', blockedReason: 'Waiting on QA env' });
    updateStatus.mockResolvedValue(updatedTask);
    const onUpdated = vi.fn();

    render(
      <TaskStatusDropdown
        task={makeTask({ status: 'BLOCKED', blockedReason: 'Waiting on API' })}
        onUpdated={onUpdated}
      />
    );

    const select = screen.getByLabelText('Status of Build API') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: '__EDIT_BLOCKER__' } });

    const textarea = await screen.findByPlaceholderText('Describe what you are waiting for');
    expect((textarea as HTMLTextAreaElement).value).toBe('Waiting on API');

    fireEvent.change(textarea, { target: { value: 'Waiting on QA env' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save reason' }));

    await waitFor(() =>
      expect(updateStatus).toHaveBeenCalledWith('t-1', {
        status: 'BLOCKED',
        reason: 'Waiting on QA env',
      })
    );
    expect(onUpdated).toHaveBeenCalledWith(updatedTask);
  });
});
