const DAY_MS = 24 * 60 * 60 * 1000;

function compactDate(value) {
  return String(value || '').replaceAll('-', '');
}

function addDays(value, days) {
  const date = new Date(`${value}T00:00:00Z`);
  return new Date(date.getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

function stamp(date = new Date()) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeText(value) {
  return String(value || '')
    .replaceAll('\\', '\\\\')
    .replaceAll('\n', '\\n')
    .replaceAll(';', '\\;')
    .replaceAll(',', '\\,');
}

function fold(line) {
  if (line.length <= 74) return line;
  const parts = [];
  let rest = line;
  parts.push(rest.slice(0, 74));
  rest = rest.slice(74);
  while (rest.length > 73) {
    parts.push(` ${rest.slice(0, 73)}`);
    rest = rest.slice(73);
  }
  if (rest) parts.push(` ${rest}`);
  return parts.join('\r\n');
}

function event({ uid, date, summary, description, location }) {
  return [
    'BEGIN:VEVENT',
    fold(`UID:${uid}`),
    `DTSTAMP:${stamp()}`,
    `DTSTART;VALUE=DATE:${compactDate(date)}`,
    `DTEND;VALUE=DATE:${compactDate(addDays(date, 1))}`,
    fold(`SUMMARY:${escapeText(summary)}`),
    fold(`DESCRIPTION:${escapeText(description)}`),
    fold(`LOCATION:${escapeText(location)}`),
    'STATUS:CONFIRMED',
    'TRANSP:TRANSPARENT',
    'END:VEVENT',
  ].join('\r\n');
}

/**
 * Builds a calendar file with an all-day pick-up and return event. Calendar
 * apps only need the date, so no timezone or server round-trip is involved.
 */
export function buildBookingIcs(booking, role = 'renter') {
  if (!booking?.id || !booking.startDate || !booking.endDate) return '';

  const title = booking.listing?.title || 'HobbyShare rental';
  const counterpart =
    role === 'owner'
      ? booking.renter?.name || 'the renter'
      : booking.owner?.name || 'the owner';
  const place = booking.listing?.location
    ? [booking.listing.location.city, booking.listing.location.country].filter(Boolean).join(', ')
    : '';
  const contact =
    role === 'owner'
      ? `Hand the item to ${counterpart}.`
      : `Meet ${counterpart} to collect the item.`;
  const link = typeof window !== 'undefined' ? `${window.location.origin}/dashboard?tab=active` : '';

  const details = [
    title,
    contact,
    place ? `Pick-up area: ${place}.` : '',
    booking.totalPrice != null
      ? `Agreed rental total: ${booking.currency} ${booking.totalPrice}.`
      : '',
    link ? `Open the rental: ${link}` : '',
    'Arrange the exact time and place in the HobbyShare message thread.',
  ]
    .filter(Boolean)
    .join('\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HobbyShare//Rental calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    event({
      uid: `${booking.id}-pickup@hobbyshare`,
      date: booking.startDate,
      summary: `Pick up: ${title}`,
      description: details,
      location: place,
    }),
    event({
      uid: `${booking.id}-return@hobbyshare`,
      date: booking.endDate,
      summary: `Return: ${title}`,
      description: details,
      location: place,
    }),
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}

export function downloadBookingIcs(booking, role = 'renter') {
  const content = buildBookingIcs(booking, role);
  if (!content) return false;

  const slug = String(booking.listing?.title || 'rental')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'rental';

  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `hobbyshare-${slug}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return true;
}
