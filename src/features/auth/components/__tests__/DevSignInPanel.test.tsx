// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/types/auth';

const signInWithDevAccount = vi.fn();
const navigate = vi.fn();

vi.mock('@/context/auth', () => ({ useAuth: () => ({ signInWithDevAccount }) }));
vi.mock('react-router', () => ({
  useNavigate: () => navigate,
  useLocation: () => ({ pathname: '/login', search: '' }),
}));

const { DevSignInPanel } = await import('../DevSignInPanel');

const STORAGE_KEY = 'labone-dev-test-accounts';
const ceoUser: AuthUser = {
  id: 'u-1',
  fullName: 'Test Lead',
  email: 'lead.qa@bl.test',
  designation: { code: 'CEO', name: 'CEO', rank: 100, logsTime: false },
  scope: { level: 'ALL', description: 'Whole organisation', locationId: null, coeLabId: null },
  homePage: 'overview',
};

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Sign in as test user' }));

describe('DevSignInPanel', () => {
  beforeEach(() => {
    localStorage.clear();
    signInWithDevAccount.mockReset();
    navigate.mockReset();
  });

  afterEach(cleanup);

  it('asks for the secret and focuses it before calling the API', () => {
    render(<DevSignInPanel />);
    fill('Test account email', 'lead.qa@bl.test');
    submit();

    expect(screen.getByRole('alert').textContent).toBe('Enter the test sign-in secret to continue.');
    expect(document.activeElement).toBe(screen.getByLabelText('Test sign-in secret'));
    expect(signInWithDevAccount).not.toHaveBeenCalled();
  });

  it('shows the API error and does not save the account when sign-in fails', async () => {
    signInWithDevAccount.mockRejectedValue({ status: 401, message: "You don't have access to LabOne" });
    render(<DevSignInPanel />);
    fill('Test account email', 'lead.qa@bl.test');
    fill('Test sign-in secret', 'wrong-secret');
    submit();

    expect((await screen.findByRole('alert')).textContent).toBe("You don't have access to LabOne");
    expect(signInWithDevAccount).toHaveBeenCalledWith('lead.qa@bl.test', 'wrong-secret');
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('saves the account and goes to the home page after a successful sign-in', async () => {
    signInWithDevAccount.mockResolvedValue(ceoUser);
    render(<DevSignInPanel />);
    fill('Test account email', '  Lead.QA@bl.test ');
    fill('Test sign-in secret', 'right-secret');
    submit();

    await waitFor(() => expect(navigate).toHaveBeenCalledWith('/overview', { replace: true }));
    expect(signInWithDevAccount).toHaveBeenCalledWith('lead.qa@bl.test', 'right-secret');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')).toEqual(['lead.qa@bl.test']);
  });
});
