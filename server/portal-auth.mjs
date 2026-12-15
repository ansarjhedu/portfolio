import bcrypt from 'bcryptjs';
import { PortalError } from './portal-security.mjs';

export const ACCESS_SECONDS = 15 * 60;
export const refreshSeconds = role => role === 'owner' ? 8 * 60 * 60 : 7 * 24 * 60 * 60;
export function validatePassword(value) {
  if (typeof value !== 'string' || value.length < 8 || Buffer.byteLength(value, 'utf8') > 72
    || !/\p{L}/u.test(value) || !/\p{Nd}/u.test(value) || !/[^\p{L}\p{N}\s]/u.test(value)
    || /[\u0000-\u001f\u007f-\u009f]/u.test(value)) {
    throw new PortalError(400, 'Use at least 8 characters with a letter, a number, and a symbol. Maximum 72 UTF-8 bytes; no control characters.');
  }
  return value;
}
export function hashPassword(value) { return bcrypt.hash(validatePassword(value), 12); }
// A fixed valid bcrypt hash ensures an unknown account still takes a bcrypt
// comparison. It is not an account password and grants no access.
const dummyHash = '$2b$12$T61rCrXQrpKnrGMcpcS5ROU82j0xrrtBvD2JvShV4DJv1A3kmE5cq';
export async function checkPassword(value, passwordHash) {
  if (typeof value !== 'string' || !value || Buffer.byteLength(value, 'utf8') > 72) return false;
  const usable = typeof passwordHash === 'string' && /^\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}$/.test(passwordHash);
  const matched = await bcrypt.compare(value, usable ? passwordHash : dummyHash);
  return usable && matched;
}
export function authCookie(name, token, maxAge, secure) {
  const path = name === 'portal_refresh' ? '/api/portal/auth' : '/api/portal';
  return name + '=' + token + '; Path=' + path + '; HttpOnly; SameSite=Strict; Max-Age=' + Math.max(0, Math.floor(maxAge)) + (secure ? '; Secure' : '');
}
export function authToken(request, name) {
  const cookies = String(request.headers.cookie || '').split(';').map(value => value.trim());
  const matches = cookies.filter(value => value.startsWith(name + '='));
  if (matches.length !== 1) return null;
  const token = matches[0].slice(name.length + 1);
  return /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
}
