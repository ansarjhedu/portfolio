// Network smoke check with an explicitly unconfigured repository; never contacts MongoDB.
import http from 'node:http';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createContactHandler } from '../server/contact-handler.mjs';

const handler = createContactHandler({ environment: {} });
const server = http.createServer(handler);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = `http://127.0.0.1:${server.address().port}`;
const fields = { intent: 'project', name: 'HTTP smoke test', email: 'smoke@example.test', message: 'This is an unsaved HTTP validation test.' };

try {
  const valid = await fetch(origin, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(fields) });
  assert.equal(valid.status, 503);
  assert.equal((await valid.json()).ok, false);
  const get = await fetch(origin);
  assert.equal(get.status, 405);
  assert.equal(get.headers.get('allow'), 'POST');
  const foreign = await fetch(origin, { method: 'POST', headers: { Origin: 'https://other.example', 'Content-Type': 'application/json' }, body: JSON.stringify(fields) });
  assert.equal(foreign.status, 403);
  assert.equal(foreign.headers.get('access-control-allow-origin'), null);
  const oversized = await new Promise((resolve, reject) => {
    const request = http.request(origin, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', 'Transfer-Encoding': 'chunked' } }, response => {
      let body = '';
      response.on('data', chunk => { body += chunk; });
      response.on('end', () => resolve({ status: response.statusCode, body: JSON.parse(body) }));
    });
    request.on('error', reject);
    request.write(JSON.stringify({ ...fields, message: 'x'.repeat(18000) }));
    request.end();
  });
  assert.equal(oversized.status, 413);
  assert.equal(oversized.body.ok, false);
  console.log('HTTP smoke passed: configuration503, method405, foreign-origin403, streamed body413 with JSON response. No database was contacted.');
} finally {
  await new Promise(resolve => server.close(resolve));
}
