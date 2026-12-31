const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || 'BL').slice(0, 2).toUpperCase();
}

export function formatShortDate(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.slice(0, 10).split('-');
  const mon = MONTHS[Number(m) - 1];
  if (!y || !m || !d || !mon) return isoDate;
  return `${Number(d)} ${mon} ${y}`;
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** The calendar date in India (UTC+5:30, no daylight saving) as YYYY-MM-DD; today by default. */
export function istDate(at: Date = new Date()): string {
  return new Date(at.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** For timestamps; formatShortDate is for plain dates and would show a timestamp's UTC day. */
export function formatTimestampDate(timestamp: string | null | undefined): string {
  return timestamp ? formatShortDate(istDate(new Date(timestamp))) : '—';
}

export function formatExperienceMonths(months: number | null | undefined): string {
  if (months == null) return '—';
  const years = Math.floor(months / 12);
  const rem = months % 12;
  if (years === 0) return `${rem} mo`;
  if (rem === 0) return `${years} yr${years === 1 ? '' : 's'}`;
  return `${years} yr${years === 1 ? '' : 's'} ${rem} mo`;
}
