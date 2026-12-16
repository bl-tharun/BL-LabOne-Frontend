import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/context/auth';
import { importsApi, isMockImportMode } from '@/services/api/importsApi';
import type { ImportStatus, TeamSheetImportResponse } from '@/types/imports';
import { isApiError } from '@/utils/problemErrors';
import { formatFileSize, validateTeamSheetFile } from '../utils/teamSheetValidation';

export interface TeamSheetImportModalProps {
  onImported: (result: TeamSheetImportResponse) => void;
  onClose: () => void;
}

const STATUS_BADGE: Record<ImportStatus, { cls: string; label: string }> = {
  COMPLETED: { cls: 'ok', label: 'Completed' },
  COMPLETED_WITH_ERRORS: { cls: 'warn', label: 'Completed with rejected rows' },
  FAILED: { cls: 'bad', label: 'Failed' },
};

export const TeamSheetImportModal: React.FC<TeamSheetImportModalProps> = ({
  onImported,
  onClose,
}) => {
  const { currentUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [result, setResult] = useState<TeamSheetImportResponse | null>(null);

  const mockMode = isMockImportMode();

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
    setError(file ? validateTeamSheetFile(file) : null);
  };

  const handleUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = validateTeamSheetFile(selectedFile);
    if (validationError || !selectedFile) {
      setError(validationError);
      return;
    }

    setError(null);
    setIsUploading(true);
    try {
      const response = await importsApi.uploadTeamSheet(selectedFile, currentUser?.email);
      setResult(response);
      if (response.createdCount > 0 || response.updatedCount > 0) {
        onImported(response);
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setSelectedFile(null);
    } catch (err) {
      setError(
        isApiError(err) ? err.message : 'Team sheet upload failed. Please check the file and try again.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleRefreshResult = async () => {
    if (!result) return;
    setError(null);
    setIsRefreshing(true);
    try {
      const latest = await importsApi.getById(result.id);
      setResult(latest);
    } catch (err) {
      setError(isApiError(err) ? err.message : 'Could not reload import status.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const busy = isUploading || isRefreshing;

  return (
    <Modal title="Import team sheet" wide onClose={onClose}>
      <p className="note" style={{ marginTop: -6 }}>
        Upload a BridgeLabz team sheet (<code>.xlsx</code> or <code>.csv</code>, up to 5 MB).
        Existing people are matched by work email and updated without creating duplicates.
      </p>

      {mockMode && (
        <p className="callout">
          Mock import active — set <code>VITE_IMPORT_API_BASE_URL</code> to connect the Python
          import service.
        </p>
      )}

      <form onSubmit={handleUpload} className="upload-box" noValidate>
        <label className="f" style={{ marginBottom: 0 }}>
          <span>Team sheet file (.xlsx or .csv, max 5 MB)</span>
          <input
            ref={fileInputRef}
            type="file"
            name="file"
            accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
            disabled={busy}
            onChange={handleFileChange}
          />
        </label>

        {selectedFile && !error && (
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="note">
              Selected: <b>{selectedFile.name}</b> ({formatFileSize(selectedFile.size)})
            </span>
          </div>
        )}

        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="note">
            Re-upload after fixing rejected rows; existing accounts are updated safely.
          </span>
          <Button type="submit" variant="primary" icon="upload" disabled={busy || !selectedFile}>
            {isUploading ? 'Uploading…' : result ? 'Upload updated sheet' : 'Upload & import'}
          </Button>
        </div>
      </form>

      {error && (
        <p className="err" role="alert" style={{ marginTop: 12 }}>
          {error}
        </p>
      )}

      {result && (
        <div style={{ marginTop: 18 }}>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
            <div>
              <h3 style={{ margin: 0 }}>{result.fileName}</h3>
              <span className="note">Import ID: {result.id}</span>
            </div>
            <div className="row">
              <span className={`badge ${STATUS_BADGE[result.status].cls}`}>
                {STATUS_BADGE[result.status].label}
              </span>
              <Button size="small" icon="refresh" disabled={busy} onClick={() => void handleRefreshResult()}>
                {isRefreshing ? 'Refreshing…' : 'Refresh result'}
              </Button>
            </div>
          </div>

          <div className="kpis" style={{ marginBottom: 14 }}>
            <div className="kpi hl">
              <b>{result.createdCount}</b>
              <span>Created</span>
            </div>
            <div className="kpi">
              <b>{result.updatedCount}</b>
              <span>Updated</span>
            </div>
            <div className="kpi">
              <b>{result.rejectedCount}</b>
              <span>Rejected</span>
            </div>
            <div className="kpi">
              <b>{result.totalRows}</b>
              <span>Total rows</span>
            </div>
          </div>

          {result.rejectedRows.length > 0 ? (
            <section className="panel" style={{ padding: 14 }}>
              <h3 style={{ marginBottom: 8 }}>Rejected rows ({result.rejectedRows.length})</h3>
              <p className="note" style={{ marginTop: 0 }}>
                Fix these rows in your spreadsheet and upload it again.
              </p>
              <div className="scroll">
                <table className="stack">
                  <thead>
                    <tr>
                      <th className="num">Row</th>
                      <th>Email</th>
                      <th>Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.rejectedRows.map((row, index) => (
                      <tr key={`${row.rowNumber}-${row.email ?? 'empty'}-${index}`}>
                        <td data-label="Row" className="num">
                          {row.rowNumber}
                        </td>
                        <td data-label="Email">{row.email || '—'}</td>
                        <td data-label="Reason">{row.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : (
            <p className="note" style={{ margin: 0 }}>
              All rows imported cleanly with zero rejections.
            </p>
          )}
        </div>
      )}

      <div className="row end" style={{ marginTop: 18 }}>
        <Button onClick={onClose} disabled={busy}>
          Close
        </Button>
      </div>
    </Modal>
  );
};
