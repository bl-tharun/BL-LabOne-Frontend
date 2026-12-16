export type ImportStatus = 'COMPLETED' | 'COMPLETED_WITH_ERRORS' | 'FAILED';

export interface ImportRejectedRow {
  rowNumber: number;
  email: string | null;
  reason: string;
}

export interface TeamSheetImportResponse {
  id: string;
  fileName: string;
  status: ImportStatus;
  totalRows: number;
  createdCount: number;
  updatedCount: number;
  rejectedCount: number;
  rejectedRows: ImportRejectedRow[];
  importedAt: string;
  importedBy: string;
}
