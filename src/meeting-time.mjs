function parts(timestamp, timeZone) {
  return Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone, calendar: 'gregory', numberingSystem: 'latn',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(timestamp)).filter(part => part.type !== 'literal').map(part => [part.type, Number(part.value)]));
}
const numericDate = value => Date.UTC(value.year, value.month - 1, value.day, value.hour || 0, value.minute || 0, value.second || 0);
const matches = (left, right) => ['year', 'month', 'day', 'hour', 'minute'].every(key => left[key] === right[key]);

export function wallTimeToInstant(value, timeZone) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value || '');
  if (!match) throw new Error('Choose a date and time.');
  try { new Intl.DateTimeFormat('en', { timeZone }).format(); } catch { throw new Error('Choose a supported time zone.'); }
  const [year, month, day, hour, minute] = match.slice(1).map(Number), desired = { year, month, day, hour, minute };
  const guess = numericDate(desired), calendar = new Date(guess);
  if (year < 2000 || year > 2100 || calendar.getUTCFullYear() !== year || calendar.getUTCMonth() + 1 !== month
    || calendar.getUTCDate() !== day || hour > 23 || minute > 59) throw new Error('Choose a real calendar date and time.');
  // Sample both sides of a possible DST transition, then verify every derived
  // instant against the desired wall time. Never silently shift missing hours.
  const offsets = new Set();
  for (let hours = -36; hours <= 36; hours += 6) {
    const sample = guess + hours * 60 * 60 * 1000;
    offsets.add(numericDate(parts(sample, timeZone)) - sample);
  }
  const candidates = [...offsets].map(offset => guess - offset).filter(timestamp => matches(parts(timestamp, timeZone), desired));
  const unique = [...new Set(candidates)];
  if (!unique.length) throw new Error('That local time does not exist because the clocks change. Choose another time.');
  if (unique.length > 1) throw new Error('That local time occurs twice because the clocks change. Choose another time, or enter its UTC time with the UTC zone.');
  return new Date(unique[0]).toISOString();
}

export function meetingTimeLabel(instant, timeZone) {
  return new Intl.DateTimeFormat(undefined, { timeZone, dateStyle: 'full', timeStyle: 'short' }).format(new Date(instant));
}

const escapeCalendar = value => String(value || '').replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
function fold(line) {
  let result = '', current = '', length = 0;
  for (const character of line) {
    const bytes = new TextEncoder().encode(character).length;
    if (length + bytes > 75) { result += current + '\r\n'; current = ' '; length = 1; }
    current += character; length += bytes;
  }
  return result + current;
}
export function meetingCalendar(meeting, now = new Date()) {
  if (!meeting || meeting.status !== 'confirmed' || !/^[a-f0-9-]{36}$/i.test(meeting.id || '')
    || !Number.isFinite(+new Date(meeting.startAt)) || ![15, 30, 45, 60].includes(meeting.durationMinutes)) throw new Error('Only a confirmed meeting can be added to a calendar.');
  const stamp = value => new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const end = +new Date(meeting.startAt) + meeting.durationMinutes * 60 * 1000;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Muhammad Ansar//Client Workspace//EN', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', 'UID:' + meeting.id + '@ansar-client-workspace', 'DTSTAMP:' + stamp(now),
    'DTSTART:' + stamp(meeting.startAt), 'DTEND:' + stamp(end), 'SUMMARY:Project conversation with Muhammad Ansar',
    'DESCRIPTION:' + escapeCalendar('Confirmed project conversation.\n' + (meeting.note || '') + '\nThe meeting link or calling method is agreed in the private conversation.'),
    'STATUS:CONFIRMED', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
