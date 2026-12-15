import { PortalError, uuidPattern } from './portal-security.mjs';

export function encodeCursor(message) {
  return message ? new Date(message.createdAt).toISOString() + '|' + (message._id || message.id) : null;
}

export function parseCursor(value) {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string' || value.length !== 61) throw new PortalError(400, 'The message cursor is invalid.');
  const [instant, id] = value.split('|');
  const createdAt = new Date(instant);
  if (!uuidPattern.test(id || '') || !Number.isFinite(+createdAt) || createdAt.toISOString() !== instant) {
    throw new PortalError(400, 'The message cursor is invalid.');
  }
  return { createdAt, id: id.toLowerCase() };
}

export function compareCursors(a, b) {
  return +a.createdAt - +b.createdAt || a.id.localeCompare(b.id);
}

export function cursorFilter(cursor, direction) {
  const operator = direction === 'before' ? '$lt' : '$gt';
  return { $or: [
    { createdAt: { [operator]: cursor.createdAt } },
    { createdAt: cursor.createdAt, _id: { [operator]: cursor.id } },
  ] };
}
