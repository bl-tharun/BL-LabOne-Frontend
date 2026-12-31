// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const listProjects = vi.fn();
const listByProject = vi.fn();
const getById = vi.fn();
const getCandidates = vi.fn();
const assign = vi.fn();
const currentUser = { id: 'u-1', designation: { code: 'COE_HEAD', rank: 70 } };

vi.mock('@/context/auth', () => ({ useAuth: () => ({ currentUser }) }));
vi.mock('@/context/toast', () => ({ useToast: () => ({ showToast: vi.fn() }) }));
vi.mock('@/services/api/projectsApi', () => ({ projectsApi: { list: listProjects } }));
vi.mock('@/services/api/tasksApi', () => ({
  tasksApi: { listByProject, getById, getCandidates, assign },
}));

const { AssignWorkPage } = await import('../AssignWorkPage');

const page = (content: unknown[]) => ({
  content,
  page: { number: 0, size: 15, totalElements: content.length, totalPages: 1 },
});

const task = (id: string, projectId: string, extra: object = {}) => ({
  id,
  projectId,
  projectName: projectId,
  title: `Task ${id}`,
  description: null,
  skills: [],
  assigneeId: null,
  assigneeName: null,
  status: 'TODO',
  priority: 'HIGH',
  startDate: '2027-01-04',
  dueDate: '2027-01-20',
  estimateHours: 8,
  loggedHours: 0,
  overdue: false,
  version: 3,
  ...extra,
});

const open = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <AssignWorkPage />
    </MemoryRouter>
  );

const pickAndAssign = async () => {
  fireEvent.click(await screen.findByRole('button', { name: 'Select' }));
  fireEvent.click(screen.getByRole('button', { name: 'Assign task' }));
};

describe('AssignWorkPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    currentUser.designation = { code: 'COE_HEAD', rank: 70 };
    listProjects.mockResolvedValue(
      page(['A', 'B'].map((id) => ({ id, name: `Project ${id}`, leadName: 'Lead', members: [] })))
    );
    listByProject.mockImplementation(async (projectId: string) =>
      page([task(`${projectId}1`, projectId), task(`${projectId}2`, projectId)])
    );
    getById.mockImplementation(async (id: string) => ({ task: task(id, id[0]), history: [] }));
    getCandidates.mockImplementation(async (taskId: string) =>
      page([
        {
          userId: `c-${taskId}`,
          fullName: `Candidate ${taskId}`,
          designationCode: 'SE',
          designationName: 'Software Engineer',
          matchedSkills: [],
          capacityHours: 42,
          plannedHoursWeek: 10,
          freeHours: 32,
          projectMember: true,
          openTasks: 0,
        },
      ])
    );
  });

  afterEach(cleanup);

  it('assigns a linked task that is not on the page, with its own dates and priority', async () => {
    assign.mockImplementation(async (id: string) => task(id, 'A', { assigneeName: 'X' }));
    open('/assign?projectId=A&taskId=A9');

    expect(await screen.findByRole('heading', { name: 'Task A9' })).toBeTruthy();
    await pickAndAssign();

    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith('A9', {
        assigneeId: 'c-A9',
        startDate: '2027-01-04',
        dueDate: '2027-01-20',
        priority: 'HIGH',
        version: 3,
      })
    );
  });

  it('loads the new lists when the project or task changes', async () => {
    open('/assign');
    await screen.findByText('Task A2');

    fireEvent.click(screen.getByRole('button', { name: /Project B/ }));
    fireEvent.click(await screen.findByText('Task B2'));

    expect(await screen.findByText('Candidate B2')).toBeTruthy();
    expect(screen.queryByText('Task A2')).toBeNull();
  });

  it('can assign again after a stale conflict and Reload task', async () => {
    assign.mockRejectedValue({ status: 409, message: 'This task was changed by someone else.' });
    open('/assign?projectId=A&taskId=A1');
    await pickAndAssign();

    getById.mockImplementation(async (id: string) => ({
      task: task(id, 'A', { version: 4, dueDate: '2027-01-25' }),
      history: [],
    }));
    fireEvent.click(await screen.findByRole('button', { name: 'Reload task' }));

    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    await waitFor(() =>
      expect(document.querySelector<HTMLInputElement>('[name="dueDate"]')?.value).toBe('2027-01-25')
    );
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: 'Assign task' }).disabled
    ).toBe(false);
  });

  it('keeps showing the chosen person when the candidate filter hides them', async () => {
    open('/assign?projectId=A&taskId=A1');
    fireEvent.click(await screen.findByRole('button', { name: 'Select' }));

    getCandidates.mockResolvedValue(page([]));
    fireEvent.change(screen.getByPlaceholderText(/filter candidates/i), {
      target: { value: 'Ravi' },
    });

    const select = document.querySelector<HTMLSelectElement>('[name="assigneeId"]')!;
    await waitFor(() => expect(select.selectedOptions[0].text).toBe('Candidate A1'));
  });

  it('offers a Module Lead only projects they lead or belong to', async () => {
    currentUser.designation = { code: 'MODULE_LEAD', rank: 50 };
    listProjects.mockResolvedValue(
      page([
        { id: 'A', name: 'Project A', leadId: 'u-9', leadName: 'Lead', members: [] },
        { id: 'B', name: 'Project B', leadId: 'u-1', leadName: 'Me', members: [] },
      ])
    );
    open('/assign');

    expect(await screen.findByRole('button', { name: 'Task B2' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Project A/ })).toBeNull();
  });

  it('shows why candidates could not be loaded', async () => {
    getCandidates.mockRejectedValue({ status: 403, message: 'Not allowed to assign.' });
    open('/assign');

    expect(await screen.findByText('Not allowed to assign.')).toBeTruthy();
    expect(screen.queryByText(/No eligible candidates/)).toBeNull();
  });
});
