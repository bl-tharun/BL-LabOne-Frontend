export interface SavedTestAccount {
  email: string;
  label: string;
  subtitle: string;
  builtIn: boolean;
}

const STORAGE_KEY = 'labone-dev-test-accounts';
const DEV_EMAIL_PATTERN = /^[^\s@]+@bl\.test$/i;

export const DEFAULT_TEST_ACCOUNTS: readonly SavedTestAccount[] = [
  { email: 'tharun@bl.test', label: 'Tharun', subtitle: 'CEO · tharun@bl.test', builtIn: true },
  {
    email: 'krishna@bl.test',
    label: 'Krishna',
    subtitle: 'Software Engineer (SE) · krishna@bl.test',
    builtIn: true,
  },
  {
    email: 'abinaya@bl.test',
    label: 'Abinaya',
    subtitle: 'Software Engineer (SE) · abinaya@bl.test',
    builtIn: true,
  },
];

export function normalizeDevEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidDevEmail(email: string): boolean {
  return DEV_EMAIL_PATTERN.test(normalizeDevEmail(email));
}

function formatLabelFromEmail(email: string): string {
  const local = email.split('@')[0] || email;
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function getAccountInitials(label: string): string {
  const parts = label.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || 'BL').slice(0, 2).toUpperCase();
}

function readCustomEmails(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string')
      .map(normalizeDevEmail)
      .filter((email) => isValidDevEmail(email));
  } catch {
    return [];
  }
}

function writeCustomEmails(emails: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(emails));
  } catch {
    // Ignore storage quota or private-browsing errors.
  }
}

function mergeAccounts(customEmails: string[]): SavedTestAccount[] {
  const seen = new Set(DEFAULT_TEST_ACCOUNTS.map((acct) => acct.email));
  const custom: SavedTestAccount[] = [];
  for (const email of customEmails) {
    if (seen.has(email)) continue;
    seen.add(email);
    custom.push({
      email,
      label: formatLabelFromEmail(email),
      subtitle: `Saved test account · ${email}`,
      builtIn: false,
    });
  }
  return [...DEFAULT_TEST_ACCOUNTS, ...custom];
}

export function loadSavedTestAccounts(): SavedTestAccount[] {
  return mergeAccounts(readCustomEmails());
}

export function saveTestAccount(email: string): SavedTestAccount[] {
  const normalized = normalizeDevEmail(email);
  if (!isValidDevEmail(normalized)) {
    return loadSavedTestAccounts();
  }
  const existing = readCustomEmails();
  const isDefault = DEFAULT_TEST_ACCOUNTS.some((acct) => acct.email === normalized);
  if (!isDefault && !existing.includes(normalized)) {
    const updated = [...existing, normalized];
    writeCustomEmails(updated);
    return mergeAccounts(updated);
  }
  return mergeAccounts(existing);
}

export function removeSavedTestAccount(email: string): SavedTestAccount[] {
  const normalized = normalizeDevEmail(email);
  const updated = readCustomEmails().filter((item) => item !== normalized);
  writeCustomEmails(updated);
  return mergeAccounts(updated);
}
