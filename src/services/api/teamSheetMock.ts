import type { ImportRejectedRow, TeamSheetImportResponse } from '@/types/imports';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_DESIGNATIONS = new Set([
  'CEO',
  'COO',
  'CTO',
  'COE_HEAD',
  'ASST_PRACTICE_HEAD',
  'ENG_HEAD',
  'MODULE_LEAD',
  'SSE',
  'SE',
  'ASE',
]);

const DEFAULT_KNOWN_EMAILS = ['tharun@bl.test', 'krishna@bl.test', 'abinaya@bl.test'];

const knownEmails = new Set<string>(DEFAULT_KNOWN_EMAILS);
const importHistory = new Map<string, TeamSheetImportResponse>();
let mockSeq = 0;

export function resetTeamSheetMock(): void {
  knownEmails.clear();
  for (const email of DEFAULT_KNOWN_EMAILS) {
    knownEmails.add(email);
  }
  importHistory.clear();
  mockSeq = 0;
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parseCsvRows(text: string): {
  totalRows: number;
  createdCount: number;
  updatedCount: number;
  rejectedRows: ImportRejectedRow[];
} {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length <= 1) {
    return { totalRows: 0, createdCount: 0, updatedCount: 0, rejectedRows: [] };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const emailIdx = headers.findIndex((h) => h === 'email' || h === 'workemail');
  const nameIdx = headers.findIndex((h) => h === 'fullname' || h === 'name');
  const desIdx = headers.findIndex((h) => h === 'designationcode' || h === 'designation' || h === 'role');

  let createdCount = 0;
  let updatedCount = 0;
  const rejectedRows: ImportRejectedRow[] = [];
  const seenInFile = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const rowNumber = i + 1;
    const cols = splitCsvLine(lines[i]);
    const rawEmail = (emailIdx >= 0 ? cols[emailIdx] : cols[0] || '').trim().toLowerCase();
    const rawName = (nameIdx >= 0 ? cols[nameIdx] : cols[1] || '').trim();
    const rawDes = (desIdx >= 0 ? cols[desIdx] : cols[2] || '').trim().toUpperCase();

    if (!rawEmail || !EMAIL_PATTERN.test(rawEmail)) {
      rejectedRows.push({
        rowNumber,
        email: rawEmail || null,
        reason: 'Missing or invalid email address',
      });
      continue;
    }

    if (seenInFile.has(rawEmail)) {
      rejectedRows.push({
        rowNumber,
        email: rawEmail,
        reason: 'Duplicate email within uploaded file',
      });
      continue;
    }
    seenInFile.add(rawEmail);

    if (nameIdx >= 0 && !rawName) {
      rejectedRows.push({
        rowNumber,
        email: rawEmail,
        reason: 'Missing full name',
      });
      continue;
    }

    if (desIdx >= 0 && rawDes && !VALID_DESIGNATIONS.has(rawDes)) {
      rejectedRows.push({
        rowNumber,
        email: rawEmail,
        reason: `Unknown designation "${rawDes}"`,
      });
      continue;
    }

    if (knownEmails.has(rawEmail)) {
      updatedCount++;
    } else {
      knownEmails.add(rawEmail);
      createdCount++;
    }
  }

  return {
    totalRows: lines.length - 1,
    createdCount,
    updatedCount,
    rejectedRows,
  };
}

function simulateXlsxImport(): {
  totalRows: number;
  createdCount: number;
  updatedCount: number;
  rejectedRows: ImportRejectedRow[];
} {
  const sampleValid = ['anbarasu@bridgelabz.com', 'sinchana@bridgelabz.com', 'vimal.raj@bridgelabz.com'];
  let createdCount = 0;
  let updatedCount = 0;

  for (const email of sampleValid) {
    if (knownEmails.has(email)) {
      updatedCount++;
    } else {
      knownEmails.add(email);
      createdCount++;
    }
  }

  const rejectedRows: ImportRejectedRow[] = [
    {
      rowNumber: 4,
      email: 'invalid-email',
      reason: 'Invalid work email format',
    },
    {
      rowNumber: 7,
      email: 'new.hire@bridgelabz.com',
      reason: 'Unknown designation "TEAM_LEAD"',
    },
  ];

  return {
    totalRows: sampleValid.length + rejectedRows.length,
    createdCount,
    updatedCount,
    rejectedRows,
  };
}

export async function mockUploadTeamSheet(
  file: File,
  importedBy = 'ceo@bl.test'
): Promise<TeamSheetImportResponse> {
  const isCsv = file.name.trim().toLowerCase().endsWith('.csv');
  let counts: ReturnType<typeof simulateXlsxImport>;

  if (isCsv && typeof file.text === 'function') {
    const text = await file.text();
    counts = parseCsvRows(text);
  } else {
    counts = simulateXlsxImport();
  }

  mockSeq += 1;
  const id = `imp-mock-${mockSeq}`;
  const rejectedCount = counts.rejectedRows.length;
  const response: TeamSheetImportResponse = {
    id,
    fileName: file.name,
    status:
      rejectedCount === 0
        ? 'COMPLETED'
        : counts.createdCount + counts.updatedCount > 0
          ? 'COMPLETED_WITH_ERRORS'
          : 'FAILED',
    totalRows: counts.totalRows,
    createdCount: counts.createdCount,
    updatedCount: counts.updatedCount,
    rejectedCount,
    rejectedRows: counts.rejectedRows,
    importedAt: new Date().toISOString(),
    importedBy,
  };

  importHistory.set(id, response);
  return response;
}

export async function getMockImportResult(id: string): Promise<TeamSheetImportResponse> {
  const found = importHistory.get(id);
  if (!found) {
    return Promise.reject({
      status: 404,
      title: 'Not Found',
      detail: 'Import record not found',
      message: 'Import record not found',
    });
  }
  return found;
}
