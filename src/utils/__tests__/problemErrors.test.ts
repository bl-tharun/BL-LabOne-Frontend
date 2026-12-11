import { describe, expect, it } from 'vitest';
import type { ApiError } from '@/types/api';
import {
  isConflictError,
  isNotFoundError,
  isValidationError,
  mapProblemErrorsToFields,
} from '../problemErrors';

describe('problemErrors', () => {
  it('maps problem-JSON field errors to form fields and applies optional aliases', () => {
    const apiErr: ApiError = {
      status: 400,
      title: 'Bad Request',
      detail: 'Validation failed',
      message: 'Validation failed',
      fieldErrors: [
        { field: 'email', message: 'must not be blank' },
        { field: 'email', message: 'must be a well-formed email address' },
        { field: 'user.coeLabId', message: 'unknown lab' },
        { field: '_global', message: 'Check form values' },
      ],
    };

    const mapped = mapProblemErrorsToFields<'email' | 'coe' | 'fullName'>(apiErr, {
      coeLabId: 'coe',
    });

    expect(mapped).toEqual({
      fieldErrors: {
        email: 'must not be blank; must be a well-formed email address',
        coe: 'unknown lab',
      },
      formError: 'Check form values',
      summary: 'Validation failed',
    });
  });

  it('puts 409/422 errors without fieldErrors into formError', () => {
    const conflictErr: ApiError = {
      status: 409,
      title: 'Conflict',
      detail: 'Cannot delete location while 2 CoE labs use it',
      message: 'Cannot delete location while 2 CoE labs use it',
    };

    expect(mapProblemErrorsToFields(conflictErr)).toEqual({
      fieldErrors: {},
      formError: 'Cannot delete location while 2 CoE labs use it',
      summary: 'Cannot delete location while 2 CoE labs use it',
    });
    expect(isConflictError(conflictErr)).toBe(true);
    expect(isNotFoundError(conflictErr)).toBe(false);
  });

  it('detects 404 and validation errors accurately', () => {
    expect(isNotFoundError({ status: 404, message: 'Not found' })).toBe(true);
    expect(isNotFoundError({ status: 403, message: 'Forbidden' })).toBe(false);
    expect(isValidationError({ status: 400, message: 'Bad request' })).toBe(true);
    expect(isValidationError({ status: 422, message: 'Unprocessable' })).toBe(true);
  });
});
