import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { createContactHandler, createRateLimiter } from '../server/contact-handler.mjs';

const valid = { intent: 'project', name: 'Demo Visitor', email: 'demo@example.test', company: 'Example company', timeline: 'Next month', message: 'I would like to discuss a storefront development project.', website: '' };
const headers = { host: '127.0.0.1:4173', origin: 'http://127.0.0.1:4173', 'content-type': 'application/json' };

async function submit(handler, { body = valid, raw, method = 'POST', extraHeaders = {}, parsed = false, chunks } = {}) {
  const serialized = raw ?? JSON.stringify(body);
  const request = Readable.from(chunks || [Buffer.from(serialized)]);
  request.method = method;
  request.headers = { ...headers, ...extraHeaders };
  request.socket = { remoteAddress: '127.0.0.1', encrypted: false };
  if (parsed) request.body = body;
  const response = {
    status: 0, headers: {},
    writeHead(status, responseHeaders) { this.status = status; this.headers = responseHeaders; },
    end(serializedResponse) { this.body = JSON.parse(serializedResponse); },
  };
  await handler(request, response);
  return response;
}

function setup(overrides = {}) {
  const records = [];
  const repository = { isConfigured: () => true, insert: async fields => { records.push(fields); return 'test-record'; }, ...overrides };
  return { records, handler: createContactHandler({ environment: {}, repository }) };
}

test('a successful acknowledged storage call returns 201 with normalized whitelisted fields', async () => {
  const { handler, records } = setup();
  const response = await submit(handler, { body: { ...valid, name: '  Demo Visitor  ' } });
  assert.equal(response.status, 201);
  assert.equal(response.body.ok, true);
  assert.equal(records.length, 1);
  assert.equal(records[0].name, 'Demo Visitor');
  assert.deepEqual(Object.keys(records[0]).sort(), ['company', 'email', 'intent', 'message', 'name', 'timeline']);
  assert.equal(response.headers['Cache-Control'], 'no-store');
  assert(!response.body.message.toLowerCase().includes('email sent'));
});

test('missing MongoDB configuration returns 503 and never claims receipt', async () => {
  const handler = createContactHandler({ environment: {} });
  const response = await submit(handler);
  assert.equal(response.status, 503);
  assert.equal(response.body.ok, false);
  assert.match(response.body.message, /email/i);
});

test('storage failures produce a safe 503 without exposing driver errors or secrets', async () => {
  const { handler } = setup({ insert: async () => { throw new Error('mongodb://secret-user:secret-password@private-host'); } });
  const response = await submit(handler);
  assert.equal(response.status, 503);
  assert.equal(response.body.ok, false);
  assert(!JSON.stringify(response).includes('secret'));
});

test('invalid fields, operator objects, arrays and extra fields never reach storage', async () => {
  for (const body of [
    { ...valid, email: { $ne: null } },
    { ...valid, message: 'short' },
    { ...valid, intent: 'administrator' },
    { ...valid, name: 'Test\r\nBcc: stolen@example.test' },
    { ...valid, company: 'x'.repeat(151) },
    { ...valid, timeline: 'x'.repeat(151) },
    { ...valid, email: 'not-an-email' },
    { ...valid, message: 'x'.repeat(5001) },
    { ...valid, role: 'admin' },
    [], null,
  ]) {
    const { handler, records } = setup();
    const response = await submit(handler, { body });
    assert.equal(response.status, 400, JSON.stringify(body).slice(0, 160));
    assert.equal(records.length, 0);
    assert.equal(response.body.ok, false);
  }
});

test('cross-origin browser requests and null origins are rejected', async () => {
  for (const extraHeaders of [
    { origin: 'https://other.example' },
    { origin: 'null' },
    { 'sec-fetch-site': 'cross-site' },
  ]) {
    const { handler, records } = setup();
    const response = await submit(handler, { extraHeaders });
    assert.equal(response.status, 403);
    assert.equal(records.length, 0);
  }
});

test('explicit production origin supports a reverse proxy and excludes other origins', async () => {
  const repository = { isConfigured: () => true, insert: async () => 'test' };
  const handler = createContactHandler({ environment: { CONTACT_ORIGIN: 'https://portfolio.example' }, repository });
  assert.equal((await submit(handler, { extraHeaders: { origin: 'https://portfolio.example' } })).status, 201);
  assert.equal((await submit(handler, { extraHeaders: { origin: 'https://another.example' } })).status, 403);
});

test('honeypot blocks the request without writing a document', async () => {
  const { handler, records } = setup();
  assert.equal((await submit(handler, { body: { ...valid, website: 'spam.example' } })).status, 400);
  assert.equal(records.length, 0);
});

test('JSON and POST are required and malformed JSON is rejected', async () => {
  const { handler, records } = setup();
  const get = await submit(handler, { method: 'GET' });
  assert.equal(get.status, 405);
  assert.equal(get.headers.Allow, 'POST');
  assert.equal((await submit(handler, { extraHeaders: { 'content-type': 'text/plain' } })).status, 415);
  assert.equal((await submit(handler, { raw: '{"broken":' })).status, 400);
  assert.equal(records.length, 0);
});

test('streamed, declared and already parsed bodies share the byte limit', async () => {
  for (const options of [
    { raw: JSON.stringify({ ...valid, message: 'x'.repeat(18000) }) },
    { extraHeaders: { 'content-length': '18000' } },
    { body: { ...valid, message: 'x'.repeat(18000) }, parsed: true },
  ]) {
    const { handler, records } = setup();
    assert.equal((await submit(handler, options)).status, 413);
    assert.equal(records.length, 0);
  }
});

test('serverless parsed bodies are validated and stored through the same handler', async () => {
  const { handler, records } = setup();
  assert.equal((await submit(handler, { parsed: true })).status, 201);
  assert.equal(records.length, 1);
});

test('rate limiting returns Retry-After and resets after the window', async () => {
  let timestamp = 0;
  const limiter = createRateLimiter({ limit: 2, windowMs: 10000, now: () => timestamp });
  const { records } = setup();
  const repository = { isConfigured: () => true, insert: async fields => records.push(fields) };
  const handler = createContactHandler({ environment: {}, repository, rateLimit: limiter });
  assert.equal((await submit(handler)).status, 201);
  assert.equal((await submit(handler)).status, 201);
  const limited = await submit(handler);
  assert.equal(limited.status, 429);
  assert.equal(limited.headers['Retry-After'], '10');
  assert.equal(records.length, 2);
  timestamp = 10001;
  assert.equal((await submit(handler)).status, 201);
});

test('direct deployment does not accept spoofed forwarded IPs to bypass the limiter', async () => {
  const repository = { isConfigured: () => true, insert: async () => 'test' };
  const handler = createContactHandler({ environment: {}, repository, rateLimit: createRateLimiter({ limit: 1 }) });
  assert.equal((await submit(handler, { extraHeaders: { 'x-forwarded-for': '1.2.3.4' } })).status, 201);
  assert.equal((await submit(handler, { extraHeaders: { 'x-forwarded-for': '5.6.7.8' } })).status, 429);
});

test('an acknowledged inquiry succeeds even when notification enqueue fails', async () => {
  const records = [];
  const handler = createContactHandler({ environment: {},
    repository: { isConfigured: () => true, async insert(fields) { records.push(fields); return 'saved-inquiry'; } },
    notifications: { async enqueueInquiry() { throw new Error('private queue failure'); } } });
  const result = await submit(handler); assert.equal(result.status, 201); assert.equal(records.length, 1);
  assert(!JSON.stringify(result.body).includes('private'));
});
