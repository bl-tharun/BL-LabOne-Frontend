// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TeamSheetImportResponse } from '@/types/imports';

const uploadTeamSheet = vi.fn();

vi.mock('@/services/api/importsApi', () => ({
  importsApi: {
    uploadTeamSheet: (...args: unknown[]) => uploadTeamSheet(...args),
  },
}));

const { TeamSheetImportModal } = await import('../TeamSheetImportModal');

function pickAndUpload(): File {
  const file = new File(['xlsx'], 'team.xlsx');
  fireEvent.change(screen.getByLabelText(/Team sheet file/), { target: { files: [file] } });
  fireEvent.click(screen.getByRole('button', { name: /^Upload/ }));
  return file;
}

describe('TeamSheetImportModal', () => {
  beforeEach(() => {
    uploadTeamSheet.mockReset();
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

  it('shows counts and rejected rows, and reports a fully rejected import', async () => {
    const allRejected: TeamSheetImportResponse = {
      id: 'imp-42',
      fileName: 'team.xlsx',
      status: 'FAILED',
      totalRows: 1,
      createdCount: 0,
      updatedCount: 0,
      unchangedCount: 0,
      rejectedCount: 1,
      rejectedRows: [{ rowNumber: 2, email: 'bad@', reason: 'Invalid email format' }],
    };
    uploadTeamSheet.mockResolvedValue(allRejected);

    const onImported = vi.fn();
    render(<TeamSheetImportModal onImported={onImported} onClose={vi.fn()} />);
    const file = pickAndUpload();

    expect(await screen.findByText('Rejected rows (1)')).toBeTruthy();
    expect(screen.getByText('Invalid email format')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toMatch(/0 unchanged, 1 rejected/);
    expect(uploadTeamSheet).toHaveBeenCalledWith(file);
    expect(onImported).toHaveBeenCalledWith(allRejected);
  });

  it('stays open on Escape while uploading, and clears the old result and file when an upload fails', async () => {
    uploadTeamSheet.mockResolvedValueOnce({
      id: 'imp-1',
      fileName: 'first.xlsx',
      status: 'COMPLETED',
      totalRows: 1,
      createdCount: 1,
      updatedCount: 0,
      unchangedCount: 0,
      rejectedCount: 0,
      rejectedRows: [],
    });
    const onClose = vi.fn();
    render(<TeamSheetImportModal onImported={vi.fn()} onClose={onClose} />);
    pickAndUpload();
    expect(await screen.findByText('first.xlsx')).toBeTruthy();

    let fail: (reason: unknown) => void = () => undefined;
    uploadTeamSheet.mockReturnValueOnce(new Promise((_, reject) => (fail = reject)));
    pickAndUpload();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();

    fail({ status: 400, message: 'Missing required columns: email' });
    expect((await screen.findByRole('alert')).textContent).toMatch(/Missing required columns/);
    expect(screen.queryByText('first.xlsx')).toBeNull();
    // Nothing selected any more, so picking the corrected file again fires a change event.
    expect((screen.getByRole('button', { name: /Upload/ }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });
});
