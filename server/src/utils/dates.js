const DAY_MS = 24 * 60 * 60 * 1000;

/** Parses a YYYY-MM-DD string into a UTC-midnight Date, or null. */
export function parseDateOnly(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

/** Formats any date-ish value as YYYY-MM-DD (UTC). */
export function toDateOnly(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

/** Inclusive rental days: Jun 1 → Jun 3 = 3 days. */
export function daysInclusive(start, end) {
  return Math.floor((end.getTime() - start.getTime()) / DAY_MS) + 1;
}

export function startOfTodayUTC() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart <= bEnd && aEnd >= bStart;
}

export function addDays(date, days) {
  return new Date(date.getTime() + days * DAY_MS);
}
