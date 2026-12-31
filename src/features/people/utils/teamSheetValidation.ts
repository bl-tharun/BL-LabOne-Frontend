export const MAX_TEAM_SHEET_BYTES = 5 * 1024 * 1024;
export const ALLOWED_TEAM_SHEET_EXTENSIONS = ['.xlsx', '.csv'] as const;

export function hasAllowedTeamSheetExtension(fileName: string): boolean {
  const lower = fileName.trim().toLowerCase();
  return ALLOWED_TEAM_SHEET_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function validateTeamSheetFile(file: File | null | undefined): string | null {
  if (!file) {
    return 'Choose an .xlsx or .csv file to upload.';
  }
  if (!hasAllowedTeamSheetExtension(file.name)) {
    return 'Unsupported file type. Upload an .xlsx or .csv file.';
  }
  if (file.size === 0) {
    return 'The selected file is empty.';
  }
  if (file.size > MAX_TEAM_SHEET_BYTES) {
    return 'File is larger than 5 MB. Split or compress the sheet and try again.';
  }
  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
