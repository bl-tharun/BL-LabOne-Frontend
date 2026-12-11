import { beforeEach, describe, expect, it, vi } from 'vitest';

const createStorageMock = () => {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
};

vi.stubGlobal('localStorage', createStorageMock());

const {
  DEFAULT_TEST_ACCOUNTS,
  getAccountInitials,
  isValidDevEmail,
  loadSavedTestAccounts,
  removeSavedTestAccount,
  saveTestAccount,
} = await import('../devTestAccounts');

describe('devTestAccounts', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('validates only @bl.test email addresses', () => {
    expect(isValidDevEmail('tharun@bl.test')).toBe(true);
    expect(isValidDevEmail('  lead.qa@BL.TEST ')).toBe(true);
    expect(isValidDevEmail('user@bridgelabz.com')).toBe(false);
    expect(isValidDevEmail('@bl.test')).toBe(false);
    expect(isValidDevEmail('')).toBe(false);
  });

  it('returns the built-in test accounts by default', () => {
    expect(loadSavedTestAccounts()).toEqual(DEFAULT_TEST_ACCOUNTS);
  });

  it('saves and removes custom @bl.test accounts without duplicating built-ins', () => {
    saveTestAccount('tharun@bl.test');
    saveTestAccount('invalid@bridgelabz.com');
    const afterSave = saveTestAccount('  Lead.Test@bl.test ');

    expect(afterSave.map((a) => a.email)).toEqual([
      'tharun@bl.test',
      'krishna@bl.test',
      'abinaya@bl.test',
      'lead.test@bl.test',
    ]);
    expect(afterSave[3]).toMatchObject({ label: 'Lead Test', builtIn: false });

    const afterRemove = removeSavedTestAccount('lead.test@bl.test');
    expect(afterRemove).toEqual(DEFAULT_TEST_ACCOUNTS);
  });

  it('computes initials cleanly', () => {
    expect(getAccountInitials('Lead Test')).toBe('LT');
    expect(getAccountInitials('Tharun')).toBe('TH');
  });
});
