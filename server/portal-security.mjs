import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { normalizeContactEmail } from './contact-validation.mjs';

export class PortalError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const MAX_FILE_SIZE = 5 * 1024 * 1024;
export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function hashSecret(secret, value) { return createHmac('sha256', secret).update(value).digest('hex'); }
export function randomToken() { return randomBytes(32).toString('base64url'); }
export function sameHash(left, right) {
  return typeof left === 'string' && typeof right === 'string' && left.length === right.length
    && timingSafeEqual(Buffer.from(left), Buffer.from(right));
}
export function canonicalEmail(value) {
  if (typeof value !== 'string' || /[\u0000-\u0020\u007f-\u009f]/u.test(value)) return null;
  return normalizeContactEmail(value)?.toLowerCase() || null;
}
export function plainText(value, { min = 0, max = 4000, multiline = true } = {}) {
  if (typeof value !== 'string') throw new PortalError(400, 'Enter a text value.');
  const disallowed = multiline ? /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u
    : /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/u;
  if (disallowed.test(value)) throw new PortalError(400, 'Remove unsupported control characters.');
  const text = value.trim();
  if (text.length < min || text.length > max) throw new PortalError(400, 'Keep this text between ' + min + ' and ' + max + ' characters.');
  return text;
}
export function exactObject(body, keys) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || ![Object.prototype, null].includes(Object.getPrototypeOf(body))
    || Reflect.ownKeys(body).some(key => !keys.includes(key))) throw new PortalError(400, 'The request contains unsupported fields.');
  return body;
}
export async function readPortalJson(request, maxBytes = 24 * 1024) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] || '')) throw new PortalError(415, 'Send this request as JSON.');
  if (Number(request.headers['content-length']) > maxBytes) { request.resume?.(); throw new PortalError(413, 'The upload is too large.'); }
  if (request.body !== undefined) {
    let serialized;
    try { serialized = typeof request.body === 'string' ? request.body : JSON.stringify(request.body); }
    catch { throw new PortalError(400, 'The request could not be read.'); }
    if (Buffer.byteLength(serialized || '') > maxBytes) throw new PortalError(413, 'The upload is too large.');
    try { return typeof request.body === 'string' ? JSON.parse(request.body) : request.body; }
    catch { throw new PortalError(400, 'The request could not be read.'); }
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += Buffer.byteLength(chunk);
    if (size > maxBytes) { request.resume?.(); throw new PortalError(413, 'The upload is too large.'); }
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new PortalError(400, 'The request could not be read.'); }
}
export function requestIsSameOrigin(request, environment) {
  if (request.headers['sec-fetch-site'] === 'cross-site') return false;
  const origin = request.headers.origin;
  if (!origin) return !['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method);
  if (typeof origin !== 'string' || origin === 'null') return false;
  try {
    const value = new URL(origin);
    if (!['http:', 'https:'].includes(value.protocol) || value.origin !== origin) return false;
    const configured = environment.PORTAL_ORIGIN || environment.CONTACT_ORIGIN;
    if (configured) return value.origin === new URL(configured).origin;
    if (environment.NODE_ENV === 'production') return false;
    return value.host === request.headers.host && ['localhost', '127.0.0.1', '[::1]'].includes(value.hostname);
  } catch { return false; }
}
export function clientAddress(request, environment) {
  if ((environment.PORTAL_TRUST_PROXY || environment.CONTACT_TRUST_PROXY) === '1') {
    const forwarded = request.headers['x-forwarded-for'];
    if (typeof forwarded === 'string') return forwarded.split(',')[0].trim().slice(0, 80);
  }
  return request.socket?.remoteAddress || 'unknown';
}
export function secureRequest(request, environment) {
  return Boolean(request.socket?.encrypted || environment.VERCEL === '1'
    || /^https:\/\//i.test(environment.PORTAL_ORIGIN || environment.CONTACT_ORIGIN || ''));
}
export function sessionCookie(token, maxAge, secure) {
  return 'portal_session=' + token + '; Path=/api/portal; HttpOnly; SameSite=Strict; Max-Age=' + maxAge + (secure ? '; Secure' : '');
}
export function sessionToken(request) {
  const cookie = String(request.headers.cookie || '').split(';').map(piece => piece.trim()).find(piece => piece.startsWith('portal_session='));
  const token = cookie?.slice('portal_session='.length);
  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
}
export function extractLinks(body) {
  const matches = body.match(/https?:\/\/[^\s<>"']+/gi) || [];
  const output = [];
  for (const match of matches.slice(0, 30)) {
    try {
      const url = new URL(match.replace(/[),.;!?]+$/, ''));
      if (url.href.length <= 2048 && !url.username && !url.password && !output.includes(url.href)) output.push(url.href);
    } catch {}
  }
  return output;
}
function docxPackage(buffer) {
  let end = -1;
  for (let at = buffer.length - 22; at >= Math.max(0, buffer.length - 65557); at--) {
    if (buffer.readUInt32LE(at) === 0x06054b50) { end = at; break; }
  }
  if (end < 0) return false;
  const count = buffer.readUInt16LE(end + 10);
  let at = buffer.readUInt32LE(end + 16), total = 0;
  if (count < 2 || count > 1000 || at >= end) return false;
  const names = new Set();
  for (let index = 0; index < count; index++) {
    if (at + 46 > end || buffer.readUInt32LE(at) !== 0x02014b50) return false;
    const flags = buffer.readUInt16LE(at + 8);
    const unpacked = buffer.readUInt32LE(at + 24);
    const nameLength = buffer.readUInt16LE(at + 28);
    const extraLength = buffer.readUInt16LE(at + 30);
    const commentLength = buffer.readUInt16LE(at + 32);
    if ((flags & 1) || unpacked === 0xffffffff) return false;
    total += unpacked;
    if (total > 30 * 1024 * 1024 || at + 46 + nameLength + extraLength + commentLength > end) return false;
    const name = buffer.subarray(at + 46, at + 46 + nameLength).toString('utf8');
    if (name.includes('..') || name.startsWith('/') || name.includes('\\') || /\.bin$/i.test(name)) return false;
    names.add(name);
    at += 46 + nameLength + extraLength + commentLength;
  }
  return names.has('[Content_Types].xml') && names.has('word/document.xml');
}
export function validateUpload(body) {
  exactObject(body, ['name', 'type', 'data']);
  if (typeof body.type !== 'string') throw new PortalError(400, 'The file type is invalid.');
  const name = plainText(body.name, { min: 1, max: 160, multiline: false });
  if (/[\/\\:<>|?*"]/u.test(name) || name === '.' || name === '..' || name.endsWith('.')) throw new PortalError(400, 'Choose a simple filename without path characters.');
  if (typeof body.data !== 'string' || body.data.length > Math.ceil(MAX_FILE_SIZE / 3) * 4
    || body.data.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(body.data)) throw new PortalError(400, 'Upload a valid file of up to 5 MB.');
  const buffer = Buffer.from(body.data, 'base64');
  if (!buffer.length || buffer.length > MAX_FILE_SIZE || buffer.toString('base64') !== body.data) throw new PortalError(400, 'Upload a valid file of up to 5 MB.');
  const extension = name.split('.').at(-1).toLowerCase();
  let mimeType;
  if (extension === 'pdf' && buffer.subarray(0, 5).toString() === '%PDF-') mimeType = 'application/pdf';
  if (extension === 'png' && buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) mimeType = 'image/png';
  if (['jpg', 'jpeg'].includes(extension) && buffer.length >= 4 && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) mimeType = 'image/jpeg';
  if (extension === 'webp' && buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP') mimeType = 'image/webp';
  if (extension === 'docx' && buffer.length >= 22 && buffer.readUInt32LE(0) === 0x04034b50 && docxPackage(buffer)) mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (['txt', 'csv'].includes(extension)) {
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(buffer); } catch {}
    if (text !== undefined && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(text)) mimeType = extension === 'txt' ? 'text/plain' : 'text/csv';
  }
  if (!mimeType || (body.type && body.type !== mimeType && body.type !== 'application/octet-stream')) throw new PortalError(400, 'Use a PDF, DOCX, TXT, CSV, PNG, JPEG, or WebP file matching its extension.');
  return { name, mimeType, size: buffer.length, buffer };
}
