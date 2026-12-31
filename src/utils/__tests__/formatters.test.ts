import { describe, expect, it } from 'vitest';
import { formatShortDate, formatTimestampDate, istDate } from '../formatters';

describe('IST dates', () => {
  it('moves to the next day at 18:30 UTC, which is midnight in India', () => {
    expect(istDate(new Date('2026-12-28T18:29:59Z'))).toBe('2026-12-28');
    expect(istDate(new Date('2026-12-28T18:30:00Z'))).toBe('2026-12-29');
  });

  it('shows a timestamp on its Indian calendar day', () => {
    expect(formatTimestampDate('2026-12-28T19:00:00Z')).toBe(formatShortDate('2026-12-29'));
    expect(formatTimestampDate(null)).toBe('—');
  });
});
