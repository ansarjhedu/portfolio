import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { createContactHandler, validateContactBody } from '../server/contact-handler.mjs';
import { createContactRecord } from '../server/contact-store.mjs';

const valid = {
  intent: 'project',
  name: 'Demo Visitor',
  email: 'demo+project@example.test',
  company: 'Example company',
  timeline: 'Next month',
  message: 'I would like to discuss a storefront development project.',
  website: '',
};

// These tests use only injected memory storage. No environment file or live DB is used.
async function submit(body, { parsed = false } = {}) {
  const records = [];
  const repository = {
    isConfigured: () => true,
    insert: async fields => { records.push(fields); return 'security-test-record'; },
  };
  const handler = createContactHandler({ environment: {}, repository });
  const request = Readable.from([Buffer.from(JSON.stringify(body))]);
  request.method = 'POST';
  request.headers = {
    host: '127.0.0.1:4173',
    origin: 'http://127.0.0.1:4173',
    'content-type': 'application/json',
  };
  request.socket = { remoteAddress: '127.0.0.1', encrypted: false };
  if (parsed) request.body = body;
  const response = {
    writeHead(status, headers) { this.status = status; this.headers = headers; },
    end(serialized) { this.body = JSON.parse(serialized); },
  };
  await handler(request, response);
  return { response, records };
}

test('optional company and timeline reject non-text operator shapes before storage', async () => {
  for (const field of ['company', 'timeline']) {
    for (const value of [{ $ne: null }, [{ $where: 'return true' }], 123, true, null]) {
      for (const parsed of [false, true]) {
        const { response, records } = await submit({ ...valid, [field]: value }, { parsed });
        assert.equal(response.status, 400, `${field} must reject ${JSON.stringify(value)}`);
        assert.equal(records.length, 0);
        assert.equal(typeof response.body.errors[field], 'string');
      }
    }
  }
});

test('omitted and empty optional values remain valid', async () => {
  const { company, timeline, ...withoutOptional } = valid;
  for (const body of [withoutOptional, { ...valid, company: '', timeline: '' }, { ...valid, company: '   ', timeline: '   ' }]) {
    const { response, records } = await submit(body);
    assert.equal(response.status, 201);
    assert.equal(records[0].company, '');
    assert.equal(records[0].timeline, '');
  }
});

test('operator, prototype, and mass-assignment keys are rejected', async () => {
  for (const key of ['$where', '__proto__', 'constructor', 'status', 'createdAt']) {
    // A computed property creates a real own __proto__ key, as parsed JSON would.
    const body = { ...valid, [key]: { polluted: true } };
    for (const parsed of [false, true]) {
      const { response, records } = await submit(body, { parsed });
      assert.equal(response.status, 400, key);
      assert.equal(records.length, 0);
      assert.equal(Object.prototype.polluted, undefined);
    }
  }
});

test('every submitted text field rejects object values instead of coercing them', async () => {
  for (const field of ['intent', 'name', 'email', 'company', 'timeline', 'message', 'website']) {
    const { response, records } = await submit({ ...valid, [field]: { $regex: '.*' } });
    assert.equal(response.status, 400, field);
    assert.equal(records.length, 0);
  }
});

test('single-line fields reject controls before whitespace trimming can hide them', async () => {
  for (const field of ['name', 'email', 'company', 'timeline']) {
    for (const value of [`${valid[field]}\r\n`, `\t${valid[field]}`, `${valid[field]}\nBcc: other@example.test`]) {
      const { response, records } = await submit({ ...valid, [field]: value });
      assert.equal(response.status, 400, `${field}: ${JSON.stringify(value)}`);
      assert.equal(records.length, 0);
      assert.equal(typeof response.body.errors[field], 'string');
    }
  }
});

test('NUL, C1, and bidirectional formatting controls are rejected in all contact text', () => {
  for (const field of ['name', 'email', 'company', 'timeline', 'message']) {
    for (const control of ['\u0000', '\u0085', '\u009b', '\u202e', '\u2066', '\u2069']) {
      const { errors } = validateContactBody({ ...valid, [field]: `${valid[field]}${control}` });
      assert.equal(typeof errors[field], 'string', `${field} must reject U+${control.codePointAt(0).toString(16)}`);
    }
  }
});

test('normal multiline messages are accepted as plain text', async () => {
  const message = 'We would like to discuss a website project.\r\nScope:\n\tA product catalog and editable pages.';
  const { response, records } = await submit({ ...valid, message });
  assert.equal(response.status, 201);
  assert.equal(records[0].message, message);
});

test('optional fields do not accept HTML markup', async () => {
  for (const field of ['company', 'timeline']) {
    for (const value of ['<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '<a href="javascript:alert(1)">Example</a>']) {
      const { response, records } = await submit({ ...valid, [field]: value });
      assert.equal(response.status, 400, field);
      assert.equal(records.length, 0);
      assert.equal(typeof response.body.errors[field], 'string');
    }
  }
});

test('email validation rejects malformed mailbox syntax and oversized components', () => {
  for (const email of [
    '.person@example.test', 'person.@example.test', 'first..last@example.test',
    'person@example..test', 'person@.example.test', 'person@example.test.',
    'person@-example.test', 'person@example-.test', 'person@example.t_est',
    'person@localhost', 'person@@example.test', 'person name@example.test',
    'Person <person@example.test>', '"quoted local"@example.test',
    `${'a'.repeat(65)}@example.test`, `person@${'a'.repeat(64)}.test`,
  ]) {
    const { errors } = validateContactBody({ ...valid, email });
    assert.equal(typeof errors.email, 'string', email);
  }
});

test('plus-tag email addresses and ordinary apostrophes remain usable', async () => {
  for (const email of ['applicant+shopify@sub.example.co.uk', "o'connor@example.test", 'developer@xn--bcher-kva.example']) {
    const body = { ...valid, email, name: "Anne O'Connor", company: "O'Connor & Sons" };
    const { response, records } = await submit(body);
    assert.equal(response.status, 201, email);
    assert.equal(records[0].email, email);
    assert.equal(records[0].name, body.name);
    assert.equal(records[0].company, body.company);
  }
});

test('SQL-looking and MongoDB-looking strings stay inert text in optional fields', async () => {
  const body = {
    ...valid,
    company: "O'Connor Research; DROP TABLE inquiries; --",
    timeline: '{"$ne":null,"$where":"return true"}',
    message: "We need help reviewing SQL SELECT statements and MongoDB {$gt: 0} filters in our application.",
  };
  const { response, records } = await submit(body);
  assert.equal(response.status, 201);
  assert.equal(records.length, 1);
  const record = records[0];
  assert.equal(record.company, body.company);
  assert.equal(record.timeline, body.timeline);
  assert.equal(record.message, body.message);
  assert(Object.values(record).every(value => typeof value === 'string'));
  assert.deepEqual(Object.keys(record).sort(), ['company', 'email', 'intent', 'message', 'name', 'timeline']);
});

test('the storage record builder rejects invalid shapes and client-owned metadata', () => {
  for (const changed of [
    { company: { $ne: null } }, { timeline: ['now'] },
    { _id: 'chosen-id' }, { status: 'approved' }, { source: 'other' },
    { createdAt: '2000-01-01' },
  ]) assert.throws(() => createContactRecord({ ...valid, ...changed }), /Invalid contact inquiry/);
  assert.throws(() => createContactRecord(Object.assign(Object.create({ company: 'inherited' }), valid)), /Invalid contact inquiry/);
});

test('storage constructs fixed metadata and preserves query-like strings as strings', () => {
  const input = { ...valid, company: "O'Connor; DROP TABLE contacts; --", timeline: '{"$ne":null}' };
  const before = Date.now();
  const record = createContactRecord(input);
  assert.deepEqual(Object.keys(record).sort(), ['_id', 'company', 'createdAt', 'email', 'intent', 'message', 'name', 'source', 'status', 'timeline']);
  assert.match(record._id, /^[0-9a-f-]{36}$/);
  assert.equal(record.company, input.company);
  assert.equal(record.timeline, input.timeline);
  assert.equal(record.status, 'new');
  assert.equal(record.source, 'portfolio-contact');
  assert(record.createdAt instanceof Date && record.createdAt.getTime() >= before);
});

test('API responses apply restrictive security headers without exposing input', async () => {
  const { response } = await submit({ ...valid, email: '<script>bad</script>' });
  assert.equal(response.status, 400);
  assert.equal(response.headers['Content-Type'], 'application/json; charset=utf-8');
  assert.equal(response.headers['Cache-Control'], 'no-store');
  assert.equal(response.headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(response.headers['Cross-Origin-Resource-Policy'], 'same-origin');
  assert.equal(response.headers['X-Frame-Options'], 'DENY');
  assert.match(response.headers['Content-Security-Policy'], /default-src 'none'/);
  assert(!JSON.stringify(response.body).includes('<script>'));
});
