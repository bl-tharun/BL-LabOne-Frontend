// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/types/auth';
import type { TeamSheetImportResponse } from '@/types/imports';

const ceoUser: AuthUser = {
  id: 'u-ceo',
  fullName: 'Tharun',
  email: 'tharun@bl.test',
  designation: { code: 'CEO', name: 'CEO', rank: 100, logsTime: false },
  scope: { level: 'ALL', description: 'Whole organisation', locationId: null, coeLabId: null },
  homePage: 'overview',
};

const uploadTeamSheet = vi.fn();
const getById = vi.fn();

vi.mock('@/context/auth', () => ({ useAuth: () => ({ currentUser: ceoUser }) }));
vi.mock('@/services/api/importsApi', () => ({
  isMockImportMode: () => true,
  importsApi: {
    uploadTeamSheet: (...args: unknown[]) => uploadTeamSheet(...args),
    getById: (...args: unknown[]) => getById(...args),
  },
}));

const { TeamSheetImportModal } = await import('../TeamSheetImportModal');

describe('TeamSheetImportModal', () => {
  beforeEach(() => {
    uploadTeamSheet.mockReset();
    getById.mockReset();
  });

  afterEach(cleanup);

  it('validates file extension client-side before uploading', () => {
    const onImported = vi.fn();
    render(<TeamSheetImportModal onImported={onImported} onClose={vi.fn()} />);

    const input = screen.getByLabelText(/Team sheet file/);
    const badFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [badFile] } });

    expect(screen.getByRole('alert').textContent).toMatch(/Unsupported file type/);
    expect(uploadTeamSheet).not.toHaveBeenCalled();
  });

  it('uploads a file, displays counts and rejected rows, and refreshes via GET /imports/{id}', async () => {
    const mockResult: TeamSheetImportResponse = {
      id: 'imp-42',
      fileName: 'bridgelabz-team.xlsx',
      status: 'COMPLETED_WITH_ERRORS',
      totalRows: 5,
      createdCount: 2,
      updatedCount: 1,
      rejectedCount: 2,
      rejectedRows: [
        { rowNumber: 4, email: 'bad@', reason: 'Invalid work email format' },
        { rowNumber: 6, email: 'x@bl.test', reason: 'Unknown designation "LEAD"' },
      ],
      importedAt: '2026-12-16T06:00:00Z',
      importedBy: 'tharun@bl.test',
    };
    uploadTeamSheet.mockResolvedValue(mockResult);
    getById.mockResolvedValue({ ...mockResult, updatedCount: 2 });

    const onImported = vi.fn();
    render(<TeamSheetImportModal onImported={onImported} onClose={vi.fn()} />);

    const input = screen.getByLabelText(/Team sheet file/);
    const xlsxFile = new File(['xlsx'], 'bridgelabz-team.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    fireEvent.change(input, { target: { files: [xlsxFile] } });
    fireEvent.click(screen.getByRole('button', { name: 'Upload & import' }));

    await waitFor(() => expect(uploadTeamSheet).toHaveBeenCalledWith(xlsxFile, 'tharun@bl.test'));
    expect(onImported).toHaveBeenCalledWith(mockResult);

    expect(await screen.findByText('Rejected rows (2)')).toBeTruthy();
    expect(screen.getByText('Invalid work email format')).toBeTruthy();
    expect(screen.getByText('Unknown designation "LEAD"')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Refresh result' }));
    await waitFor(() => expect(getById).toHaveBeenCalledWith('imp-42'));
  });
});
