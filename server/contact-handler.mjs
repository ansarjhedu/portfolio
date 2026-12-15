import { createContactRepository } from './contact-store.mjs';
import { validateContactBody } from './contact-validation.mjs';
import { createNotificationService } from './notification-outbox.mjs';
export { validateContactBody } from './contact-validation.mjs';

const BODY_LIMIT = 16 * 1024;
const unavailable = 'The contact form is temporarily unavailable. Please contact me by email.';

class RequestError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function json(response, status, body, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    'Cross-Origin-Resource-Policy': 'same-origin',
    'X-Frame-Options': 'DENY',
    ...headers,
  });
  response.end(JSON.stringify(body));
}

function allowedOrigin(request, environment) {
  if (request.headers['sec-fetch-site'] === 'cross-site') return false;
  const supplied = request.headers.origin;
  if (!supplied) return true;
  if (typeof supplied !== 'string' || supplied === 'null') return false;
  try {
    const actual = new URL(supplied);
    if (!['http:', 'https:'].includes(actual.protocol) || actual.origin !== supplied) return false;
    if (environment.CONTACT_ORIGIN) return actual.origin === new URL(environment.CONTACT_ORIGIN).origin;
    // Browser callers cannot set Host. Deployed reverse proxies should set CONTACT_ORIGIN.
    const host = request.headers.host;
    if (typeof host !== 'string') return false;
    const protocol = request.socket?.encrypted ? 'https:' : 'http:';
    if (actual.host !== host) return false;
    return actual.protocol === protocol || (environment.VERCEL === '1' && actual.protocol === 'https:');
  } catch { return false; }
}

function clientKey(request, environment) {
  // Do not trust a visitor-supplied X-Forwarded-For on a directly exposed Node server.
  if (environment.CONTACT_TRUST_PROXY === '1') {
    const forwarded = request.headers['x-forwarded-for'];
    if (typeof forwarded === 'string') return forwarded.split(',')[0].trim().slice(0, 80);
  }
  return request.socket?.remoteAddress || 'unknown';
}

export function createRateLimiter({ limit = 8, windowMs = 10 * 60 * 1000, maxEntries = 10000, now = Date.now } = {}) {
  const attempts = new Map();
  return key => {
    const timestamp = now();
    let entry = attempts.get(key);
    if (!entry || entry.reset <= timestamp) {
      if (attempts.size >= maxEntries) {
        for (const [candidate, value] of attempts) if (value.reset <= timestamp) attempts.delete(candidate);
        if (attempts.size >= maxEntries) attempts.delete(attempts.keys().next().value);
      }
      entry = { count: 0, reset: timestamp + windowMs };
      attempts.set(key, entry);
    }
    entry.count += 1;
    return { allowed: entry.count <= limit, retryAfter: Math.max(1, Math.ceil((entry.reset - timestamp) / 1000)) };
  };
}

async function readBody(request) {
  const declaredSize = Number(request.headers['content-length']);
  if (declaredSize > BODY_LIMIT) {
    request.resume();
    throw new RequestError(413, 'Your inquiry is too large. Please shorten the message.');
  }
  // Node serverless adapters may supply an already parsed body. Apply the same size and shape checks.
  if (request.body !== undefined) {
    const serialized = typeof request.body === 'string' ? request.body : JSON.stringify(request.body);
    if (Buffer.byteLength(serialized || '') > BODY_LIMIT) throw new RequestError(413, 'Your inquiry is too large. Please shorten the message.');
    try { return typeof request.body === 'string' ? JSON.parse(request.body) : request.body; }
    catch { throw new RequestError(400, 'Your inquiry could not be read. Please try again.'); }
  }
  const chunks = [];
  let bytes = 0;
  // Keep the response socket open when rejecting an oversized streamed request.
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length;
    if (bytes > BODY_LIMIT) {
      request.resume();
      throw new RequestError(413, 'Your inquiry is too large. Please shorten the message.');
    }
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new RequestError(400, 'Your inquiry could not be read. Please try again.'); }
}

export function createContactHandler({ environment = process.env, repository = createContactRepository(environment), rateLimit = createRateLimiter(),
  notifications = createNotificationService({ environment }) } = {}) {
  return async (request, response) => {
    if (request.method !== 'POST') {
      json(response, 405, { ok: false, message: 'Use the contact form to submit an inquiry.' }, { Allow: 'POST' });
      return;
    }
    if (!allowedOrigin(request, environment)) {
      json(response, 403, { ok: false, message: 'Please submit your inquiry from this website.' });
      return;
    }
    if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] || '')) {
      json(response, 415, { ok: false, message: 'Submit your inquiry using the contact form.' });
      return;
    }
    const rate = rateLimit(clientKey(request, environment));
    if (!rate.allowed) {
      json(response, 429, { ok: false, message: 'Too many attempts. Please wait a few minutes or contact me by email.' }, { 'Retry-After': String(rate.retryAfter) });
      return;
    }
    try {
      const { fields, errors } = validateContactBody(await readBody(request));
      if (Object.keys(errors).length) {
        json(response, 400, { ok: false, message: 'Please check the highlighted fields.', errors });
        return;
      }
      if (!repository.isConfigured()) {
        json(response, 503, { ok: false, message: unavailable });
        return;
      }
      const inquiryId = await repository.insert(fields);
      // A queued alert is awaited; it is never a detached SMTP send. The source
      // inquiry's persisted pending marker recovers queue failures after restart.
      try { await notifications.enqueueInquiry({ inquiryId }); } catch {}
      json(response, 201, { ok: true, message: 'Your inquiry has been received.' });
    } catch (error) {
      if (error instanceof RequestError) json(response, error.status, { ok: false, message: error.message });
      else json(response, 503, { ok: false, message: unavailable });
      // Do not log connection strings, submitted contact data, or database errors.
    }
  };
}
