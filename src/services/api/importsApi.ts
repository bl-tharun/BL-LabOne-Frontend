import type { TeamSheetImportResponse } from '@/types/imports';
import { importApiClient } from './client';
import { ENDPOINTS } from './endpoints';

/** The import service's own field names (snake_case, unlike the Java API). */
interface RawImportResponse {
  id: string;
  file_name: string;
  rows_read: number;
  rows_created: number;
  rows_updated: number;
  rows_rejected: number;
  records: {
    row: number;
    email: string | null;
    status: 'created' | 'updated' | 'unchanged' | 'rejected';
    message: string | string[];
  }[];
}

function toImportResponse(raw: RawImportResponse): TeamSheetImportResponse {
  const rejectedRows = raw.records
    .filter((record) => record.status === 'rejected')
    .map((record) => ({
      rowNumber: record.row,
      email: record.email,
      reason: [record.message].flat().join('; '),
    }));

  return {
    id: raw.id,
    fileName: raw.file_name,
    status:
      raw.rows_rejected === 0
        ? 'COMPLETED'
        : raw.rows_rejected < raw.rows_read
          ? 'COMPLETED_WITH_ERRORS'
          : 'FAILED',
    totalRows: raw.rows_read,
    createdCount: raw.rows_created,
    updatedCount: raw.rows_updated,
    unchangedCount: raw.records.filter((record) => record.status === 'unchanged').length,
    rejectedCount: raw.rows_rejected,
    rejectedRows,
  };
}

export const importsApi = {
  async uploadTeamSheet(file: File): Promise<TeamSheetImportResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const { data } = await importApiClient.post<RawImportResponse>(
      ENDPOINTS.IMPORTS.TEAM_SHEET,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return toImportResponse(data);
  },
};
