// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/types/auth';

const getUserById = vi.fn();

const ceoUser: AuthUser = {
  id: 'u-ceo',
  fullName: 'Tharun',
  email: 'tharun@bl.test',
  designation: { code: 'CEO', name: 'CEO', rank: 100, logsTime: false },
  scope: { level: 'ALL', description: 'Whole organisation', locationId: null, coeLabId: null },
  homePage: 'overview',
};

vi.mock('@/context/auth', () => ({ useAuth: () => ({ currentUser: ceoUser }) }));
vi.mock('@/context/toast', () => ({ useToast: () => ({ showToast: vi.fn() }) }));
vi.mock('react-router', () => ({
  useParams: () => ({ id: 'missing-id' }),
  useNavigate: () => vi.fn(),
  Link: ({ to, children, className }: { to: string; children: React.ReactNode; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}));
vi.mock('@/services/api/usersApi', () => ({
  usersApi: {
    getById: (...args: unknown[]) => getUserById(...args),
    list: vi.fn().mockResolvedValue({
      content: [],
      page: { size: 200, number: 0, totalElements: 0, totalPages: 0 },
    }),
  },
}));
vi.mock('@/services/api/locationsApi', () => ({
  locationsApi: {
    list: vi.fn().mockResolvedValue({
      content: [],
      page: { size: 100, number: 0, totalElements: 0, totalPages: 0 },
    }),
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
vi.mock('@/services/api/designationsApi', () => ({
  designationsApi: {
    list: vi.fn().mockResolvedValue({
      content: [],
      page: { size: 50, number: 0, totalElements: 0, totalPages: 0 },
    }),
  },
}));

const { PersonDetailPage } = await import('../PersonDetailPage');

describe('PersonDetailPage', () => {
  beforeEach(() => {
    getUserById.mockReset();
  });

  afterEach(cleanup);

  it('shows NotFoundState when GET /users/{id} returns 404', async () => {
    getUserById.mockRejectedValue({ status: 404, message: 'User not found' });

    render(<PersonDetailPage />);

    expect(await screen.findByRole('heading', { name: 'Not found' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to people' }).getAttribute('href')).toBe(
      '/engineers'
    );
  });
});
