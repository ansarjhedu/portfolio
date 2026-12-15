import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApplication } from '../server/application.mjs';
import { productionConfigurationErrors, validateRuntime } from '../server/runtime-config.mjs';
import { createMaintenanceWorker } from '../server/maintenance-worker.mjs';

const valid = { NODE_ENV: 'production', MONGODB_URI: 'mongodb://test.invalid', PORTAL_OWNER_EMAIL: 'owner@example.test',
  PORTAL_SESSION_SECRET: 'x'.repeat(48), CONTACT_ORIGIN: 'https://portfolio.example', PORTAL_ORIGIN: 'https://portfolio.example',
  SMTP_HOST: 'smtp.example.test', SMTP_USER: 'owner@example.test', SMTP_PASS: 'inert-test-value' };

test('production refuses incomplete, insecure, or mismatched configuration without echoing values', () => {
  assert.deepEqual(productionConfigurationErrors(valid), []);
  assert.equal(validateRuntime(valid).host, '0.0.0.0');
  assert.equal(validateRuntime({}).host, '127.0.0.1');
  for (const origin of ['http://portfolio.example', 'https://portfolio.example/path', 'https://a:b@portfolio.example', 'https://other.example']) {
    assert(productionConfigurationErrors({ ...valid, PORTAL_ORIGIN: origin }).includes('PORTAL_ORIGIN'));
  }
  assert.throws(() => validateRuntime({ ...valid, PORTAL_SESSION_SECRET: 'private-short-secret' }), error => !error.message.includes('private-short-secret'));
  assert.throws(() => validateRuntime({ PORT: 'not-a-port' }));
});

test('production application routes APIs and health separately and protects private HTML', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'portfolio-http-'));
  try {
    await writeFile(join(directory, 'index.html'), '<html><script>window.example=true</script></html>');
    await writeFile(join(directory, '404.html'), 'Missing');
    const calls = [];
    const app = createApplication({ directory, environment: {},
      contactHandler: async (_req, res) => { calls.push('contact'); res.end('contact'); },
      portalHandler: async (_req, res) => { calls.push('portal'); res.end('portal'); } });
    const request = async (url, method = 'GET') => {
      const res = { writeHead(status, headers) { this.status = status; this.headers = headers; return this; }, end(body) { this.body = body; } };
      await app({ url, method }, res); return res;
    };
    assert.equal((await request('/healthz')).status, 200);
    assert.equal((await request('/healthz', 'HEAD')).body, undefined);
    assert.equal((await request('/healthz', 'POST')).status, 405);
    const home = await request('/'); assert.equal(home.status, 200);
    assert.match(home.headers['Content-Security-Policy'], /sha256-/);
    const privatePage = await request('/portal/missing');
    assert.equal(privatePage.headers['Cache-Control'], 'no-store');
    assert.equal(privatePage.headers['X-Robots-Tag'], 'noindex, nofollow');
    assert.equal((await request('/.env')).status, 404);
    assert.equal((await request('/', 'POST')).status, 405);
    await request('/api/contact', 'POST'); await request('/api/portal/session');
    assert.deepEqual(calls, ['contact', 'portal']);
    assert.equal((await request('/api/unrecognized')).status, 404);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('maintenance does not overlap, retries failures, and bounds cleanup frequency', async () => {
  let time = 100, sends = 0, cleanups = 0, release;
  const errors = [], gate = new Promise(resolve => { release = resolve; });
  const worker = createMaintenanceWorker({ now: () => time, cleanupIntervalMs: 1000,
    notifications: { async processBatch() { sends++; if (sends === 1) await gate; if (sends === 2) throw new Error('private provider data'); return { sent: 1 }; } },
    repository: { async cleanupAbandonedUploads({ limit }) { assert.equal(limit, 100); cleanups++; return { deletedFiles: 0 }; } },
    onError: area => errors.push(area) });
  const first = worker.runOnce(), concurrent = worker.runOnce(); release();
  await Promise.all([first, concurrent]); assert.equal(sends, 1); assert.equal(cleanups, 1);
  const failed = await worker.runOnce(); assert.equal(failed.notificationsFailed, true); assert.deepEqual(errors, ['notifications']);
  assert.equal(cleanups, 1);
  time += 1001; await worker.runOnce(); assert.equal(sends, 3); assert.equal(cleanups, 2);
  await worker.stop();
});
