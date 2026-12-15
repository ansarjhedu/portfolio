import test from 'node:test';
import assert from 'node:assert/strict';
import { wallTimeToInstant, meetingCalendar } from '../src/meeting-time.mjs';
test('meeting times convert half-hour, quarter-hour and DST offsets accurately', () => {
  assert.equal(wallTimeToInstant('2027-01-15T10:30', 'Asia/Karachi'), '2027-01-15T05:30:00.000Z');
  assert.equal(wallTimeToInstant('2027-01-15T10:30', 'Asia/Kathmandu'), '2027-01-15T04:45:00.000Z');
  assert.equal(wallTimeToInstant('2027-07-15T10:30', 'America/New_York'), '2027-07-15T14:30:00.000Z');
  assert.equal(wallTimeToInstant('2027-01-15T10:30', 'Australia/Adelaide'), '2027-01-15T00:00:00.000Z');
});
test('DST gaps, repeated times, invalid calendar dates and invalid zones are rejected', () => {
  assert.throws(() => wallTimeToInstant('2027-03-14T02:30', 'America/New_York'), /does not exist/);
  assert.throws(() => wallTimeToInstant('2027-11-07T01:30', 'America/New_York'), /occurs twice/);
  assert.throws(() => wallTimeToInstant('2027-02-30T10:30', 'UTC'), /real calendar/);
  assert.throws(() => wallTimeToInstant('2027-01-15T10:30', 'invented-zone'), /supported time zone/);
});
test('calendar exports require confirmation and escape content without header injection', () => {
  const meeting = { id: '11223344-5566-4788-9abc-aabbccddeeff', startAt: '2027-01-15T10:30:00.000Z', durationMinutes: 30, status: 'confirmed', note: 'Brief, scope; notes\nATTENDEE:evil\r\n' + 'é'.repeat(150) };
  assert.throws(() => meetingCalendar({ ...meeting, status: 'requested' }));
  const ics = meetingCalendar(meeting, new Date('2027-01-01T00:00:00Z'));
  assert(ics.includes('DTSTART:20270115T103000Z\r\nDTEND:20270115T110000Z'));
  assert(!ics.includes('\r\nATTENDEE:')); assert(ics.replace(/\r\n /g, '').includes('Brief\\, scope\\; notes\\nATTENDEE:evil'));
  assert(ics.split('\r\n').every(line => Buffer.byteLength(line) <= 75));
});
