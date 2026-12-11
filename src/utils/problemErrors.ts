import type { ApiError } from '@/types/api';

export interface MappedProblemErrors<TField extends string = string> {
  fieldErrors: Partial<Record<TField, string>>;
  formError: string | null;
  summary: string | null;
}

export function isApiError(error: unknown): error is ApiError {
  return (
    typeof error === 'object' &&
    error !== null &&
    typeof (error as ApiError).status === 'number' &&
    typeof (error as ApiError).message === 'string'
  );
}

export function isNotFoundError(error: unknown): boolean {
  return isApiError(error) && error.status === 404;
}

export function isConflictError(error: unknown): boolean {
  return isApiError(error) && error.status === 409;
}

export function isValidationError(error: unknown): boolean {
  return isApiError(error) && (error.status === 400 || error.status === 422);
}

function resolveFieldKey<TField extends string>(
  rawField: string,
  fieldAliases?: Partial<Record<string, TField>>
): TField | null {
  const trimmed = rawField.trim();
  if (!trimmed || trimmed === '_global' || trimmed === 'request') {
    return null;
  }

  if (fieldAliases && trimmed in fieldAliases) {
    return fieldAliases[trimmed] ?? null;
  }

  // Strip nested bean path prefixes such as "user.email" when no full-path alias exists.
  const leaf = trimmed.includes('.') ? trimmed.slice(trimmed.lastIndexOf('.') + 1) : trimmed;
  if (fieldAliases && leaf in fieldAliases) {
    return fieldAliases[leaf] ?? null;
  }

  return trimmed as TField;
}

/**
 * Maps an RFC 9457 Problem JSON error (normalized as ApiError) into per-field messages
 * and a form-level fallback message.
 */
export function mapProblemErrorsToFields<TField extends string = string>(
  error: unknown,
  fieldAliases?: Partial<Record<string, TField>>
): MappedProblemErrors<TField> {
  if (!isApiError(error)) {
    const fallback = error instanceof Error && error.message ? error.message : 'Something went wrong.';
    return { fieldErrors: {}, formError: fallback, summary: fallback };
  }

  const fieldErrors: Partial<Record<TField, string>> = {};
  const globalMessages: string[] = [];

  for (const item of error.fieldErrors ?? []) {
    const message = item.message?.trim();
    if (!message) continue;

    const targetField = resolveFieldKey(item.field ?? '', fieldAliases);
    if (!targetField) {
      if (!globalMessages.includes(message)) {
        globalMessages.push(message);
      }
      continue;
    }

    const existing = fieldErrors[targetField];
    if (!existing) {
      fieldErrors[targetField] = message;
    } else if (!existing.split('; ').includes(message)) {
      fieldErrors[targetField] = `${existing}; ${message}`;
    }
  }

  const hasFieldErrors = Object.keys(fieldErrors).length > 0;
  const summary = error.detail || error.message || null;
  const formError =
    globalMessages.length > 0
      ? globalMessages.join('; ')
      : hasFieldErrors
        ? null
        : summary;

  return { fieldErrors, formError, summary };
}
