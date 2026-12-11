// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/types/auth';

const mockUser: { current: AuthUser } = {
  current: {
    id: 'u-ceo',
    fullName: 'Tharun',
    email: 'tharun@bl.test',
    designation: { code: 'CEO', name: 'CEO', rank: 100, logsTime: false },
    scope: { level: 'ALL', description: 'Whole organisation', locationId: null, coeLabId: null },
    homePage: 'overview',
  },
};

const navigate = vi.fn();
const showToast = vi.fn();
const listLocations = vi.fn();
const createLocation = vi.fn();

vi.mock('@/context/auth', () => ({ useAuth: () => ({ currentUser: mockUser.current }) }));
vi.mock('@/context/toast', () => ({ useToast: () => ({ showToast }) }));
vi.mock('react-router', () => ({ useNavigate: () => navigate }));
vi.mock('@/services/api/locationsApi', () => ({
  locationsApi: {
    list: (...args: unknown[]) => listLocations(...args),
    create: (...args: unknown[]) => createLocation(...args),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));
vi.mock('@/services/api/coeLabsApi', () => ({
  coeLabsApi: {
    list: vi.fn().mockResolvedValue({
      content: [],
      page: { size: 100, number: 0, totalElements: 0, totalPages: 0 },
    }),
  },
}));
vi.mock('@/services/api/usersApi', () => ({
  usersApi: {
    list: vi.fn().mockResolvedValue({
      content: [],
      page: { size: 200, number: 0, totalElements: 0, totalPages: 0 },
    }),
  },
}));

const { LocationsPage } = await import('../LocationsPage');

describe('LocationsPage', () => {
  beforeEach(() => {
    listLocations.mockReset();
    createLocation.mockReset();
    navigate.mockReset();
    showToast.mockReset();
    mockUser.current = {
      ...mockUser.current,
      designation: { code: 'CEO', name: 'CEO', rank: 100, logsTime: false },
    };
  });

  afterEach(cleanup);

  it('fetches locations from /locations and maps 400 problem JSON field errors in the modal', async () => {
    listLocations.mockResolvedValue({
      content: [
        {
          id: 'loc-1',
          code: 'BLR',
          name: 'Bangalore',
          kind: 'Head office',
          createdAt: '2026-12-01T00:00:00Z',
          updatedAt: '2026-12-01T00:00:00Z',
        },
      ],
      page: { size: 25, number: 0, totalElements: 1, totalPages: 1 },
    });

    createLocation.mockRejectedValue({
      status: 400,
      message: 'Validation failed',
      fieldErrors: [{ field: 'code', message: 'Location code already exists' }],
    });

    render(<LocationsPage />);
    expect(await screen.findByText('Bangalore')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Add location' }));
    fireEvent.change(screen.getByPlaceholderText('e.g. HYD'), { target: { value: 'BLR' } });
    fireEvent.change(screen.getByPlaceholderText('e.g. Hyderabad'), {
      target: { value: 'Bengaluru' },
    });
    fireEvent.click(screen.getAllByRole('button', { name: 'Add location' })[1]);

    await waitFor(() =>
      expect(screen.getByText('Location code already exists')).toBeTruthy()
    );
  });

  it('hides Add/Edit/Delete actions for CTO', async () => {
    mockUser.current = {
      ...mockUser.current,
      designation: { code: 'CTO', name: 'CTO', rank: 90, logsTime: false },
    };
    listLocations.mockResolvedValue({
      content: [],
      page: { size: 25, number: 0, totalElements: 0, totalPages: 0 },
    });

    render(<LocationsPage />);
    await waitFor(() => expect(listLocations).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Add location' })).toBeNull();
  });
});
