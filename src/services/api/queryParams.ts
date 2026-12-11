/** Removes empty, null, and undefined query parameters and trims string filters. */
export function cleanQueryParams<T extends object>(params?: T): Record<string, unknown> | undefined {
  if (!params) return undefined;

  const cleaned: Record<string, unknown> = {};
  for (const [key, rawValue] of Object.entries(params)) {
    if (rawValue === undefined || rawValue === null) continue;
    if (typeof rawValue === 'string') {
      const trimmed = rawValue.trim();
      if (!trimmed) continue;
      cleaned[key] = trimmed;
      continue;
    }
    cleaned[key] = rawValue;
  }

  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}
