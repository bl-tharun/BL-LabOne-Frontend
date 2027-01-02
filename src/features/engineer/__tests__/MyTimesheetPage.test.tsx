// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { istDate } from '@/utils/formatters';

const getMyWeek = vi.fn();
const addEntry = vi.fn();
const updateEntry = vi.fn();
const listProjects = vi.fn();
const listByProject = vi.fn();
const currentUser = { id: 'u-1' };

vi.mock('@/context/auth', () => ({ useAuth: () => ({ currentUser }) }));
vi.mock('@/context/toast', () => ({ useToast: () => ({ showToast: vi.fn() }) }));
vi.mock('@/services/api/timesheetsApi', () => ({
  timesheetsApi: { getMyWeek, addEntry, updateEntry },
}));
vi.mock('@/services/api/projectsApi', () => ({ projectsApi: { list: listProjects } }));
vi.mock('@/services/api/tasksApi', () => ({ tasksApi: { listByProject } }));

const { MyTimesheetPage } = await import('../MyTimesheetPage');

const page = (content: unknown[]) => ({
  content,
  page: { number: 0, size: 100, totalElements: content.length, totalPages: 1 },
});

const week = (weekStart: string, entries: unknown[] = []) => ({
  weekStart,
  weekEnd: weekStart,
  dailyTargetMinutes: 420,
  totalWeekMinutes: 360,
  days: [
    {
      id: 'd-1',
      userId: 'u-1',
      workDate: istDate(),
      status: 'DRAFT',
      totalMinutes: 360,
      belowTargetFlag: true,
      entries,
    },
  ],
});

const field = (name: string) =>
  document.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="${name}"]`)!;
const change = (name: string, value: string) =>
  fireEvent.change(field(name), { target: { value } });

describe('MyTimesheetPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getMyWeek.mockImplementation(async (weekStart: string) => week(weekStart));
    addEntry.mockResolvedValue({});
    updateEntry.mockResolvedValue({});
    listProjects.mockResolvedValue(
      page([
        { id: 'p-other', name: 'Alpha', leadId: 'u-9', members: [{ userId: 'u-8' }] },
        { id: 'p-mine', name: 'Beta', leadId: 'u-9', members: [{ userId: 'u-1' }] },
      ])
    );
    listByProject.mockResolvedValue(page([{ id: 't-1', title: 'Build API', status: 'TODO' }]));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('logs project work on a task with the codes the API accepts', async () => {
    render(<MyTimesheetPage />);
    await screen.findByText('Build API', {}, { timeout: 5000 });

    expect(screen.queryByRole('option', { name: 'Alpha' })).toBeNull();
    expect(screen.getByText(/short of a 7 h day/)).toBeTruthy();

    change('taskId', 't-1');
    change('minutes', '270');
    change('description', 'Wrote the endpoint');
    fireEvent.submit(field('description').closest('form')!);

    await waitFor(() =>
      expect(addEntry).toHaveBeenCalledWith(istDate(), {
        activityType: 'PROJECT_WORK',
        projectId: 'p-mine',
        taskId: 't-1',
        minutes: 270,
        workStatus: 'IN_PROGRESS',
        description: 'Wrote the endpoint',
      })
    );
  });

  it('sends no work status without a task', async () => {
    render(<MyTimesheetPage />);
    await screen.findByText('Build API', {}, { timeout: 5000 });

    change('description', 'Planning');
    fireEvent.submit(field('description').closest('form')!);

    await waitFor(() =>
      expect(addEntry.mock.calls[0]?.[1]).toMatchObject({ taskId: null, workStatus: null })
    );
  });

  it('keeps the project of a meeting entry when it is edited', async () => {
    getMyWeek.mockImplementation(async (weekStart: string) =>
      week(weekStart, [
        {
          id: 'e-1',
          activityType: 'MEETING',
          projectId: 'p-mine',
          projectName: 'Beta',
          taskId: null,
          minutes: 60,
          workStatus: null,
          description: 'Standup',
        },
      ])
    );
    render(<MyTimesheetPage />);
    fireEvent.click(await screen.findByRole('button', { name: /edit/i }));
    fireEvent.submit(field('description').closest('form')!);

    await waitFor(() =>
      expect(updateEntry).toHaveBeenCalledWith(
        'e-1',
        expect.objectContaining({ activityType: 'MEETING', projectId: 'p-mine' })
      )
    );
  });

  it('says that projects could not be loaded instead of that there are none', async () => {
    listProjects.mockRejectedValue({ status: 500, message: 'Server error.' });
    render(<MyTimesheetPage />);

    expect(await screen.findByText('Could not load your projects')).toBeTruthy();
    expect(screen.queryByText('You are not on any project')).toBeNull();
  });

  it('moves on to the new week when the tab was left open over the weekend', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-09T06:00:00Z') });
    render(<MyTimesheetPage />);
    await waitFor(() => expect(getMyWeek.mock.calls[0]?.[0]).toBe('2027-01-04'));

    vi.setSystemTime(new Date('2027-01-11T06:00:00Z'));
    fireEvent.focus(window);

    await waitFor(() => expect(getMyWeek.mock.lastCall?.[0]).toBe('2027-01-11'));
  });

  it('does not show the old week while another week loads', async () => {
    render(<MyTimesheetPage />);
    await screen.findByText(/short of a 7 h day/);

    getMyWeek.mockReturnValue(new Promise(() => undefined));
    fireEvent.click(screen.getByRole('button', { name: /Previous/ }));

    expect(await screen.findByText('Loading timesheet…')).toBeTruthy();
    expect(field('description')).toBeNull();
  });
});
