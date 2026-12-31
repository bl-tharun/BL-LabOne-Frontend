// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PagedResponse } from '@/types/api';
import type { AppUserResponse } from '@/types/people';
import type { ProjectResponse } from '@/types/projects';
import type { TaskResponse } from '@/types/tasks';

const listAllTasks = vi.fn();
const listProjects = vi.fn();
const listUsers = vi.fn();
const showToast = vi.fn();

let currentUser = {
  id: 'u-lead',
  designation: { code: 'MODULE_LEAD', rank: 40 },
};

vi.mock('@/context/auth', () => ({ useAuth: () => ({ currentUser }) }));
vi.mock('@/context/toast', () => ({ useToast: () => ({ showToast }) }));
vi.mock('@/services/api/tasksApi', () => ({
  tasksApi: { listAll: listAllTasks },
}));
vi.mock('@/services/api/projectsApi', () => ({
  projectsApi: { list: listProjects },
}));
vi.mock('@/services/api/usersApi', () => ({
  usersApi: { list: listUsers },
}));

const { MyTasksPage } = await import('../MyTasksPage');

function emptyPage<T>(content: T[] = []): PagedResponse<T> {
  return {
    content,
    page: { size: 50, number: 0, totalElements: content.length, totalPages: 1 },
  };
}

describe('MyTasksPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    currentUser = { id: 'u-lead', designation: { code: 'MODULE_LEAD', rank: 40 } };
    listAllTasks.mockResolvedValue(emptyPage<TaskResponse>());
    listProjects.mockResolvedValue(
      emptyPage<ProjectResponse>([
        {
          id: 'p-1',
          name: 'PayLedger',
          type: 'INTERNAL',
          coeLabId: null,
          coeLabName: null,
          leadId: 'u-lead',
          leadName: 'Lead',
          status: 'ACTIVE',
          startDate: '2026-12-01',
          endDate: '2027-02-01',
          description: null,
          plannedHoursWeek: 8,
          members: [],
          createdBy: 'u-lead',
          createdAt: '2026-12-01T00:00:00Z',
          updatedAt: '2026-12-01T00:00:00Z',
          version: 1,
        },
      ])
    );
    listUsers.mockResolvedValue(
      emptyPage<AppUserResponse>([
        {
          id: 'u-eng-1',
          fullName: 'Asha Rao',
          designationCode: 'SOFTWARE_ENGINEER',
          status: 'ACTIVE',
        } as AppUserResponse,
      ])
    );
  });

  afterEach(cleanup);

  it('exposes assigneeId filter for Module Leads and above and resets it on Clear', async () => {
    render(
      <MemoryRouter>
        <MyTasksPage />
      </MemoryRouter>
    );

    const assigneeSelect = await screen.findByLabelText('Filter by assignee');
    fireEvent.change(assigneeSelect, { target: { value: 'u-eng-1' } });

    await waitFor(() =>
      expect(listAllTasks).toHaveBeenLastCalledWith(
        expect.objectContaining({ assigneeId: 'u-eng-1' }),
        expect.anything()
      )
    );

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

    await waitFor(() =>
      expect(listAllTasks).toHaveBeenLastCalledWith(
        expect.not.objectContaining({ assigneeId: 'u-eng-1' }),
        expect.anything()
      )
    );
  });

  it('does not load or render assignee filter for engineers', async () => {
    currentUser = { id: 'u-eng-1', designation: { code: 'SOFTWARE_ENGINEER', rank: 20 } };

    render(
      <MemoryRouter>
        <MyTasksPage />
      </MemoryRouter>
    );

    await waitFor(() => expect(listAllTasks).toHaveBeenCalled());
    expect(listUsers).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Filter by assignee')).toBeNull();
  });
});
