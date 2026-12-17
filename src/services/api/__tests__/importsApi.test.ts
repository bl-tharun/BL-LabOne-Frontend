import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const envMock = {
  apiBaseUrl: 'https://java.example.com/api/v1',
  importApiBaseUrl: 'https://python.example.com/api/v1',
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
const { importsApi } = await import('../importsApi');

describe('importsApi', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('posts the file as multipart and converts the service response for the screen', async () => {
    // Field names as returned by POST /imports/team-sheet in BL-LabOne-Ai-agent.
    const post = vi.spyOn(importApiClient, 'post').mockResolvedValue({
      data: {
        id: 'imp-1',
        file_name: 'team.xlsx',
        uploaded_by: 'u-ceo',
        rows_read: 4,
        rows_created: 1,
        rows_updated: 1,
        rows_rejected: 1,
        records: [
          { row: 2, email: 'a@bl.test', status: 'created', message: 'Employee created successfully' },
          { row: 3, email: 'b@bl.test', status: 'updated', message: 'Employee updated successfully' },
          { row: 4, email: 'c@bl.test', status: 'unchanged', message: 'No changes detected' },
          {
            row: 5,
            email: null,
            status: 'rejected',
            message: ['email is required', 'location is required'],
          },
        ],
      },
    });

    const file = new File(['excel-bytes'], 'team.xlsx');
    const res = await importsApi.uploadTeamSheet(file);

    expect(res).toEqual({
      id: 'imp-1',
      fileName: 'team.xlsx',
      status: 'COMPLETED_WITH_ERRORS',
      totalRows: 4,
      createdCount: 1,
      updatedCount: 1,
      unchangedCount: 1,
      rejectedCount: 1,
      rejectedRows: [
        { rowNumber: 5, email: null, reason: 'email is required; location is required' },
      ],
    });
    expect(post).toHaveBeenCalledWith('/imports/team-sheet', expect.any(FormData), {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    expect((post.mock.calls[0][1] as FormData).get('file')).toBe(file);
    expect(importApiClient.defaults.timeout).toBe(60_000);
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
