import { describe, expect, it } from 'vitest';
import {
  MAX_TEAM_SHEET_BYTES,
  formatFileSize,
  validateTeamSheetFile,
} from '../teamSheetValidation';

const makeFile = (name: string, size: number, type = 'text/csv'): File => {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

describe('teamSheetValidation', () => {
  it('accepts .xlsx and .csv files up to 5 MB', () => {
    expect(validateTeamSheetFile(makeFile('team.csv', 1024))).toBeNull();
    expect(validateTeamSheetFile(makeFile('TeamSheet.XLSX', MAX_TEAM_SHEET_BYTES))).toBeNull();
  });

  it('rejects missing, empty, oversized, or unsupported files', () => {
    expect(validateTeamSheetFile(null)).toBe('Choose an .xlsx or .csv file to upload.');
    expect(validateTeamSheetFile(makeFile('notes.pdf', 100))).toMatch(/Unsupported file type/);
    expect(validateTeamSheetFile(makeFile('empty.csv', 0))).toBe('The selected file is empty.');
    expect(validateTeamSheetFile(makeFile('big.xlsx', MAX_TEAM_SHEET_BYTES + 1))).toMatch(
      /larger than 5 MB/
    );
  });

  it('formats file sizes cleanly', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2.00 MB');
  });
});
