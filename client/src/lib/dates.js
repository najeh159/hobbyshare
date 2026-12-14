const DAY_MS = 86400000;

const MONTHS = [
  'جانفي',
  'فيفري',
  'مارس',
  'أفريل',
  'ماي',
  'جوان',
  'جويلية',
  'أوت',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

const MONTHS_SHORT = ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

export const WEEKDAYS = ['الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت', 'الأحد'];
export const WEEKDAYS_SHORT = ['اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت', 'أحد'];

export function toDateOnly(value) {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function todayISO() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
    .toISOString()
    .slice(0, 10);
}

export function addDaysISO(iso, days) {
  const date = new Date(`${iso}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + Number(days));
  return date.toISOString().slice(0, 10);
}

export function daysInclusive(start, end) {
  if (!start || !end) return 0;
  const diff = Date.parse(`${end}T00:00:00.000Z`) - Date.parse(`${start}T00:00:00.000Z`);
  if (Number.isNaN(diff) || diff < 0) return 0;
  return Math.floor(diff / DAY_MS) + 1;
}

export function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart <= bEnd && aEnd >= bStart;
}

export function formatDate(iso, options = {}) {
  if (!iso) return '—';
  const date = new Date(`${toDateOnly(iso)}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return '—';
  const day = date.getUTCDate();
  const month = (options.short ? MONTHS_SHORT : MONTHS)[date.getUTCMonth()];
  return options.hideYear ? `${day} ${month}` : `${day} ${month} ${date.getUTCFullYear()}`;
}

export function formatDateRange(start, end) {
  if (!start || !end) return '—';
  if (start === end) return formatDate(start);
  return `${formatDate(start, { hideYear: true })} — ${formatDate(end)}`;
}

export function formatMonth(year, month) {
  return `${MONTHS[month]} ${year}`;
}

export function getMonthGrid(year, month) {
  const first = new Date(Date.UTC(year, month, 1));
  const startWeekday = (first.getUTCDay() + 6) % 7;
  const start = new Date(first);
  start.setUTCDate(1 - startWeekday);

  const cells = [];
  for (let i = 0; i < 42; i += 1) {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + i);
    cells.push({
      iso: date.toISOString().slice(0, 10),
      day: date.getUTCDate(),
      inMonth: date.getUTCMonth() === month,
    });
  }
  return cells;
}

export function isPast(iso) {
  return iso < todayISO();
}

export function monthRange(fromISO, toISO) {
  const from = new Date(`${fromISO}T00:00:00.000Z`);
  const to = new Date(`${toISO}T00:00:00.000Z`);
  const months = [];
  let year = from.getUTCFullYear();
  let month = from.getUTCMonth();
  const endYear = to.getUTCFullYear();
  const endMonth = to.getUTCMonth();
  let guard = 0;
  while ((year < endYear || (year === endYear && month <= endMonth)) && guard < 36) {
    months.push({ year, month });
    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
    guard += 1;
  }
  return months;
}
