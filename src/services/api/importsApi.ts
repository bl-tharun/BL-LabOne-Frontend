import { env } from '@/config/env';
import type { TeamSheetImportResponse } from '@/types/imports';
import { importApiClient } from './client';
import { ENDPOINTS } from './endpoints';
import { getMockImportResult, mockUploadTeamSheet } from './teamSheetMock';

const IMPORT_UPLOAD_TIMEOUT_MS = 60_000;

export function isMockImportMode(): boolean {
  return !env.importApiBaseUrl;
}

export const importsApi = {
  async uploadTeamSheet(
    file: File,
    importedByEmail?: string
  ): Promise<TeamSheetImportResponse> {
    if (isMockImportMode()) {
      return mockUploadTeamSheet(file, importedByEmail);
    }

    const formData = new FormData();
    formData.append('file', file);

    const { data } = await importApiClient.post<TeamSheetImportResponse>(
      ENDPOINTS.IMPORTS.TEAM_SHEET,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: IMPORT_UPLOAD_TIMEOUT_MS,
      }
    );
    return data;
  },

  async getById(id: string, signal?: AbortSignal): Promise<TeamSheetImportResponse> {
    if (isMockImportMode()) {
      return getMockImportResult(id);
    }

    const { data } = await importApiClient.get<TeamSheetImportResponse>(
      ENDPOINTS.IMPORTS.byId(id),
      { signal }
    );
    return data;
  },
};
