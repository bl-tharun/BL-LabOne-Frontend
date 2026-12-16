import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const envMock = {
  apiBaseUrl: 'https://java.example.com/api/v1',
  importApiBaseUrl: '',
  googleClientId: '',
  devSignInEnabled: false,
};

vi.mock('@/config/env', () => ({ env: envMock }));

const createStorageMock = () => {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, String(value)),
    removeItem: (key: string) => store.delete(key),
    clear: () => store.clear(),
  };
};

vi.stubGlobal('sessionStorage', createStorageMock());

const { importApiClient, setAccessSession } = await import('../client');
const { importsApi, isMockImportMode } = await import('../importsApi');
const { resetTeamSheetMock } = await import('../teamSheetMock');

describe('importsApi', () => {
  beforeEach(() => {
    envMock.importApiBaseUrl = '';
    resetTeamSheetMock();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('runs against mock mode when VITE_IMPORT_API_BASE_URL is empty and updates on re-upload', async () => {
    expect(isMockImportMode()).toBe(true);

    const csv = [
      'email,fullName,designationCode',
      'anbarasu@bridgelabz.com,Anbarasu,SE',
      'bad-email,Broken Row,SE',
      'tharun@bl.test,Tharun,CEO',
      'unknown@bl.test,Unknown Role,TEAM_LEAD',
    ].join('\n');

    const file = new File([csv], 'team.csv', { type: 'text/csv' });
    Object.defineProperty(file, 'text', { value: async () => csv });

    const first = await importsApi.uploadTeamSheet(file, 'tharun@bl.test');
    expect(first.createdCount).toBe(1);
    expect(first.updatedCount).toBe(1);
    expect(first.rejectedCount).toBe(2);
    expect(first.rejectedRows).toEqual([
      { rowNumber: 3, email: 'bad-email', reason: 'Missing or invalid email address' },
      { rowNumber: 5, email: 'unknown@bl.test', reason: 'Unknown designation "TEAM_LEAD"' },
    ]);

    const fetched = await importsApi.getById(first.id);
    expect(fetched.id).toBe(first.id);

    const second = await importsApi.uploadTeamSheet(file, 'tharun@bl.test');
    expect(second.createdCount).toBe(0);
    expect(second.updatedCount).toBe(2);
    expect(second.rejectedCount).toBe(2);
  });

  it('posts multipart/form-data with 60s timeout and fetches by id when VITE_IMPORT_API_BASE_URL is set', async () => {
    envMock.importApiBaseUrl = 'https://python.example.com/api/v1';
    expect(isMockImportMode()).toBe(false);

    const post = vi.spyOn(importApiClient, 'post').mockResolvedValue({
      data: {
        id: 'imp-1',
        fileName: 'team.xlsx',
        status: 'COMPLETED',
        totalRows: 10,
        createdCount: 8,
        updatedCount: 2,
        rejectedCount: 0,
        rejectedRows: [],
        importedAt: '2026-12-16T06:00:00Z',
        importedBy: 'tharun@bl.test',
      },
    });
    const get = vi.spyOn(importApiClient, 'get').mockResolvedValue({
      data: { id: 'imp-1', status: 'COMPLETED' },
    });

    const file = new File(['excel-bytes'], 'team.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    const res = await importsApi.uploadTeamSheet(file);
    expect(res.id).toBe('imp-1');
    expect(post).toHaveBeenCalledWith(
      '/imports/team-sheet',
      expect.any(FormData),
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60_000,
      }
    );
    const sentForm = post.mock.calls[0][1] as FormData;
    expect(sentForm.get('file')).toBe(file);

    await importsApi.getById('imp-1');
    expect(get).toHaveBeenCalledWith('/imports/imp-1', { signal: undefined });
  });

  it('attaches the Bearer token to importApiClient requests', () => {
    setAccessSession('jwt-123', '2026-12-16T18:00:00Z');
    const requestHandler = (
      importApiClient.interceptors.request as unknown as {
        handlers: { fulfilled: (cfg: { headers: Record<string, string> }) => { headers: Record<string, string> } }[];
      }
    ).handlers[0].fulfilled;

    const config = requestHandler({ headers: {} });
    expect(config.headers.Authorization).toBe('Bearer jwt-123');
  });
});
