// Explicit, isolated MongoDB integration check. Never uses the live portal DB,
// never sends mail, and drops only the uniquely named database it creates.
import assert from 'node:assert/strict';
import { randomUUID, randomBytes } from 'node:crypto';
import { Readable } from 'node:stream';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { MongoClient } from 'mongodb';
import { createPortalHandler } from '../server/portal-handler.mjs';
import { createPortalRepository, closePortalDatabase, MAX_CONVERSATION_STORAGE } from '../server/portal-store.mjs';
import { validateUpload } from '../server/portal-security.mjs';
import { hashPassword } from '../server/portal-auth.mjs';

if (!process.argv.includes('--isolated-live-db')) throw new Error('Pass --isolated-live-db to run this isolated integration check.');
process.loadEnvFile('.env');
const testDatabase = 'portfolio_qa_portal_' + randomBytes(8).toString('hex');
assert(/^portfolio_qa_portal_[a-f0-9]{16}$/.test(testDatabase) && testDatabase !== process.env.MONGODB_DB);
let timestamp = Date.now();
const environment = {
  MONGODB_URI: process.env.MONGODB_URI, MONGODB_DB: testDatabase,
  PORTAL_SESSION_SECRET: randomBytes(48).toString('hex'),
  PORTAL_OWNER_EMAIL: 'owner@example.test', PORTAL_ORIGIN: 'http://127.0.0.1:4173',
};
const repository = createPortalRepository(environment);
const delivered = new Map();
const mailer = { isConfigured: () => true, async sendCode({ email, code }) { delivered.set(email, code); } };
const handler = createPortalHandler({ environment, repository, mailer, now: () => timestamp });
const audit = { scope: 'Real MongoDB in an isolated temporary database; injected mailer, no actual emails.', checks: [], cleanedUp: false };
let administrativeClient, connected = false, currentCheck = 'connect';

async function request(path, { method = 'GET', body = {}, cookie } = {}) {
  const req = Readable.from([Buffer.from(JSON.stringify(body))]);
  req.url = '/api/portal' + path; req.method = method;
  req.headers = { host: '127.0.0.1:4173', origin: 'http://127.0.0.1:4173', 'content-type': 'application/json' };
  if (cookie) req.headers.cookie = cookie;
  req.socket = { encrypted: false, remoteAddress: '127.0.0.1' };
  const res = {
    headersSent: false,
    writeHead(status, headers) { this.status = status; this.headers = headers; this.headersSent = true; },
    end(value) { this.raw = value; this.body = this.headers['Content-Type']?.startsWith('application/json') ? JSON.parse(String(value)) : value; },
  };
  await handler(req, res); return res;
}
async function challenge(email) {
  const result = await request('/auth/request', { method: 'POST', body: { email, name: 'Integration Test' } });
  assert.equal(result.status, 200, currentCheck + ': request code');
  return { challengeId: result.body.challengeId, code: delivered.get(email) };
}
async function login(email) {
  if (email === environment.PORTAL_OWNER_EMAIL) {
    await repository.bootstrapOwnerPassword(email, await hashPassword('isolated-owner-password-7!'), timestamp);
    const result = await request('/auth/login', { method: 'POST', body: { email, password: 'isolated-owner-password-7!' } });
    assert.equal(result.status, 200, currentCheck + ': owner password login');
    return { ...result.body, cookie: cookies(result) };
  }
  const code = await challenge(email);
  const result = await request('/auth/verify', { method: 'POST', body: code });
  assert.equal(result.status, 200, currentCheck + ': verify code');
  return { ...result.body, cookie: cookies(result) };
}
function cookies(result) {
  return result.headers['Set-Cookie'].filter(value => /^portal_(access|refresh)=/.test(value)).map(value => value.split(';')[0]).join('; ');
}
const onlyCookie = (cookie, name) => cookie.split('; ').find(value => value.startsWith(name + '='));
function pass(label) { audit.checks.push({ test: label, passed: true }); }

try {
  administrativeClient = new MongoClient(environment.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  await administrativeClient.connect();
  connected = true;
  const db = administrativeClient.db(testDatabase);
  currentCheck = 'atomic OTP replay protection';
  const code = await challenge('client-a@example.test');
  const verified = await Promise.all([1, 2].map(() => request('/auth/verify', { method: 'POST', body: code })));
  assert.deepEqual(verified.map(x => x.status).sort(), [200, 400], currentCheck);
  const accepted = verified.find(x => x.status === 200);
  const a = { ...accepted.body, cookie: cookies(accepted) };
  pass(currentCheck);

  currentCheck = 'separate verified clients and owner';
  const b = await login('client-b@example.test'); let owner = await login('owner@example.test');
  assert.notEqual(a.conversationId, b.conversationId);
  assert.equal(a.user.role, 'client'); assert.equal(owner.user.role, 'owner');
  assert.equal((await db.collection('portal_users').findOne({ email: owner.user.email })).role, 'owner');
  assert.equal((await request('/auth/request', { method: 'POST', body: { email: owner.user.email } })).status, 403);
  pass(currentCheck);

  const base = '/conversations/' + a.conversationId;
  currentCheck = 'transactional message retries remain idempotent';
  const messageBody = { body: 'Integration test project brief: https://example.com/project-brief', clientMessageId: randomUUID() };
  const sent = await request(base + '/messages', { method: 'POST', cookie: a.cookie, body: messageBody });
  assert.equal(sent.status, 201, currentCheck);
  const retries = await Promise.all([1, 2].map(() => request(base + '/messages', { method: 'POST', cookie: a.cookie, body: messageBody })));
  assert(retries.every(x => x.status === 201 && x.body.message.id === sent.body.message.id), currentCheck);
  assert.equal(await db.collection('portal_messages').countDocuments({ conversationId: a.conversationId }), 1);
  pass(currentCheck);

  currentCheck = 'private GridFS upload and download';
  const bytes = Buffer.from('Isolated portal attachment test. No private content.');
  const uploadBody = { name: 'integration-brief.txt', type: 'text/plain', data: bytes.toString('base64') };
  const upload = await request(base + '/files', { method: 'POST', cookie: a.cookie, body: uploadBody });
  assert.equal(upload.status, 201, currentCheck + ': upload');
  const fileId = upload.body.file.id;
  assert.equal((await request('/files/' + fileId, { cookie: owner.cookie })).status, 404, 'unattached file remains private to uploader');
  const attachment = await request(base + '/messages', { method: 'POST', cookie: a.cookie, body: { body: 'A test attachment.', attachmentIds: [fileId], clientMessageId: randomUUID() } });
  assert.equal(attachment.status, 201, currentCheck + ': attach');
  const downloaded = await request('/files/' + fileId, { cookie: owner.cookie });
  assert.equal(downloaded.status, 200); assert(Buffer.from(downloaded.raw).equals(bytes));
  assert.match(downloaded.headers['Content-Disposition'], /^attachment;/);
  pass(currentCheck);

  currentCheck = 'cross-client messages, resources, uploads and downloads are denied';
  for (const path of [base + '/messages', base + '/resources', '/files/' + fileId]) {
    assert.equal((await request(path, { cookie: b.cookie })).status, 404, currentCheck);
  }
  assert.equal((await request(base + '/files', { method: 'POST', cookie: b.cookie, body: uploadBody })).status, 404);
  pass(currentCheck);

  currentCheck = 'owner replies and shared resource views';
  assert.equal((await request(base + '/messages', { method: 'POST', cookie: owner.cookie, body: { body: 'Owner reply for integration testing.', clientMessageId: randomUUID() } })).status, 201);
  const history = await request(base + '/messages', { cookie: a.cookie });
  assert.equal(history.body.messages.length, 3); assert(history.body.messages.some(x => x.senderRole === 'owner'));
  const resources = await request(base + '/resources', { cookie: owner.cookie });
  assert.equal(resources.body.files.length, 1); assert.equal(resources.body.links[0].url, 'https://example.com/project-brief');
  pass(currentCheck);

  currentCheck = 'unread counters and archive lifecycle';
  assert.equal((await request(base + '/read', { method: 'POST', cookie: owner.cookie, body: { cursor: history.body.nextCursor } })).status, 200);
  assert.equal((await db.collection('portal_conversations').findOne({ _id: a.conversationId })).ownerUnread, 0);
  assert.equal((await request(base + '/archive', { method: 'POST', cookie: owner.cookie, body: { archived: true } })).status, 200);
  assert.equal((await db.collection('portal_conversations').findOne({ _id: a.conversationId })).archived, true);
  await request(base + '/messages', { method: 'POST', cookie: a.cookie, body: { body: 'Follow-up reopens the archived conversation.', clientMessageId: randomUUID() } });
  assert.equal((await db.collection('portal_conversations').findOne({ _id: a.conversationId })).archived, false);
  pass(currentCheck);

  currentCheck = 'seen watermark preserves later incoming messages during concurrent reads';
  const seen = (await request(base + '/messages', { cookie: owner.cookie })).body.nextCursor;
  await request(base + '/messages', { method: 'POST', cookie: a.cookie, body: { body: 'Arrived after the received page.', clientMessageId: randomUUID() } });
  const ack = await request(base + '/read', { method: 'POST', cookie: owner.cookie, body: { cursor: seen } });
  assert.equal(ack.status, 200); assert.equal(ack.body.unreadCount, 1);
  await Promise.all([
    request(base + '/read', { method: 'POST', cookie: owner.cookie, body: { cursor: seen } }),
    request(base + '/messages', { method: 'POST', cookie: a.cookie, body: { body: 'Racing with the read acknowledgment.', clientMessageId: randomUUID() } }),
  ]);
  assert.equal((await db.collection('portal_conversations').findOne({ _id: a.conversationId })).ownerUnread, 2);
  const newest = (await request(base + '/messages', { cookie: owner.cookie })).body.nextCursor;
  assert.equal((await request(base + '/read', { method: 'POST', cookie: owner.cookie, body: { cursor: newest } })).body.unreadCount, 0);
  assert.equal((await request(base + '/read', { method: 'POST', cookie: owner.cookie, body: { cursor: seen } })).body.unreadCount, 0, 'stale acknowledgment cannot rewind read watermark');
  const foreignCursor = newest.split('|')[0] + '|' + randomUUID();
  assert.equal((await request(base + '/read', { method: 'POST', cookie: owner.cookie, body: { cursor: foreignCursor } })).status, 400);
  pass(currentCheck);

  currentCheck = 'timestamp-tied history and forward catch-up over multiple full pages';
  const tieTime = new Date(timestamp + 1000);
  const fixtures = Array.from({ length: 257 }, (_, index) => ({
    _id: '00000000-0000-4000-8000-' + String(index + 1).padStart(12, '0'), conversationId: b.conversationId,
    senderId: b.user.id, senderRole: 'client', clientMessageId: randomUUID(), createdAt: tieTime,
    body: 'Legacy timestamp tie ' + (index + 1), attachments: [], links: [],
  }));
  await db.collection('portal_messages').insertMany(fixtures);
  await db.collection('portal_conversations').updateOne({ _id: b.conversationId }, { $set: { updatedAt: tieTime, lastMessageAt: tieTime, ownerUnread: 257 } });
  const historyPath = '/conversations/' + b.conversationId + '/messages?limit=100';
  let backwards = await request(historyPath, { cookie: b.cookie });
  const allHistory = [...backwards.body.messages];
  while (backwards.body.hasMore) {
    backwards = await request(historyPath + '&before=' + encodeURIComponent(backwards.body.cursor), { cookie: b.cookie });
    assert.equal(backwards.status, 200); allHistory.push(...backwards.body.messages);
  }
  assert.equal(allHistory.length, 257); assert.equal(new Set(allHistory.map(item => item.id)).size, 257);
  let forwardCursor = tieTime.toISOString() + '|' + fixtures[0]._id;
  const caughtUp = [];
  for (let page = 0; page < 4; page++) {
    const result = await request(historyPath + '&after=' + encodeURIComponent(forwardCursor), { cookie: b.cookie });
    assert.equal(result.status, 200); caughtUp.push(...result.body.messages);
    forwardCursor = result.body.nextCursor || forwardCursor;
    if (!result.body.hasMore) break;
  }
  assert.deepEqual(caughtUp.map(item => item.id), fixtures.slice(1).map(item => item._id));
  // Even a frozen server clock cannot place a newly committed message behind
  // the last received cursor in this conversation.
  const later = await request('/conversations/' + b.conversationId + '/messages', { method: 'POST', cookie: b.cookie, body: { body: 'A later commit with an earlier clock value.', clientMessageId: randomUUID() } });
  assert.equal(later.status, 201); assert(new Date(later.body.message.createdAt) > tieTime);
  const lastPage = await request(historyPath + '&after=' + encodeURIComponent(forwardCursor), { cookie: b.cookie });
  assert.deepEqual(lastPage.body.messages.map(item => item.id), [later.body.message.id]);
  pass(currentCheck);

  currentCheck = 'atomic storage quota under simultaneous uploads';
  await db.collection('portal_conversations').updateOne({ _id: a.conversationId }, { $set: { storageBytes: MAX_CONVERSATION_STORAGE - bytes.length } });
  const quotaResults = await Promise.all([1, 2].map(() => request(base + '/files', { method: 'POST', cookie: a.cookie, body: uploadBody })));
  assert.deepEqual(quotaResults.map(x => x.status).sort(), [201, 413]);
  assert.equal((await db.collection('portal_conversations').findOne({ _id: a.conversationId })).storageBytes, MAX_CONVERSATION_STORAGE);
  pass(currentCheck);

  currentCheck = 'legacy quota backfill includes unattached GridFS files';
  await db.collection('portal_conversations').updateOne({ _id: a.conversationId }, { $unset: { storageBytes: '' } });
  const additional = await repository.saveFile(a.conversationId, a.user, validateUpload(uploadBody), timestamp);
  assert(additional.id);
  const storedBytes = await db.collection('portal_uploads.files').aggregate([{ $match: { 'metadata.conversationId': a.conversationId } }, { $group: { _id: null, total: { $sum: '$length' } } }]).next();
  assert.equal((await db.collection('portal_conversations').findOne({ _id: a.conversationId })).storageBytes, storedBytes.total);
  pass(currentCheck);

  currentCheck = 'bcrypt password setup preserves conversation and revokes previous credentials';
  const oldClientCookie = a.cookie;
  const password = 'isolated-client-password-7!';
  const saved = await request('/auth/password', { method: 'POST', cookie: a.cookie, body: { password } });
  assert.equal(saved.status, 200); assert.equal(saved.body.user.hasPassword, true);
  assert.equal(saved.body.conversationId, a.conversationId);
  const account = await db.collection('portal_users').findOne({ _id: a.user.id });
  assert.match(account.passwordHash, /^\$2[aby]\$12\$/); assert.equal(account.role, 'client');
  assert.equal(saved.body.user.passwordHash, undefined);
  assert.equal((await request('/conversations', { cookie: oldClientCookie })).status, 401);
  assert.equal((await request('/auth/refresh', { method: 'POST', cookie: oldClientCookie })).status, 401);
  a.cookie = cookies(saved);
  const signedIn = await request('/auth/login', { method: 'POST', body: { email: a.user.email, password } });
  assert.equal(signedIn.status, 200); assert.equal(signedIn.body.conversationId, a.conversationId);
  assert.equal((await request('/auth/password', { method: 'POST', cookie: a.cookie, body: { password: 'isolated-next-password-7!', currentPassword: 'incorrect' } })).status, 403);
  pass(currentCheck);

  currentCheck = 'persisted role changes invalidate owner access';
  await db.collection('portal_users').updateOne({ _id: owner.user.id }, { $set: { role: 'client' }, $inc: { authVersion: 1 } });
  assert.equal((await request('/conversations', { cookie: owner.cookie })).status, 401);
  assert.equal((await request('/auth/refresh', { method: 'POST', cookie: owner.cookie })).status, 401);
  owner = await login('owner@example.test');
  pass(currentCheck);

  currentCheck = 'owner availability expires instead of becoming stale';
  assert.equal((await request('/availability', { method: 'PUT', cookie: owner.cookie, body: { status: 'available', message: 'Integration status' } })).status, 200);
  assert.equal((await request('/availability')).body.availability.status, 'available');
  timestamp += 16 * 60 * 1000;
  assert.equal((await request('/availability')).body.availability.status, 'away');
  pass(currentCheck);

  currentCheck = 'expired access refreshes once and replay revokes the entire family';
  assert.equal((await request('/conversations', { cookie: b.cookie })).status, 401);
  const renewed = await request('/auth/refresh', { method: 'POST', cookie: b.cookie });
  assert.equal(renewed.status, 200);
  const renewedCookie = cookies(renewed);
  assert.equal((await request('/conversations', { cookie: renewedCookie })).status, 200);
  assert.equal((await request('/auth/refresh', { method: 'POST', cookie: b.cookie })).status, 401);
  assert.equal((await request('/conversations', { cookie: renewedCookie })).status, 401);
  assert.equal((await request('/auth/refresh', { method: 'POST', cookie: renewedCookie })).status, 401);
  pass(currentCheck);

  currentCheck = 'logout with refresh-only credentials revokes all access in its family';
  const fresh = await request('/auth/login', { method: 'POST', body: { email: a.user.email, password } });
  assert.equal(fresh.status, 200); const freshCookie = cookies(fresh);
  assert.equal((await request('/auth/logout', { method: 'POST', cookie: onlyCookie(freshCookie, 'portal_refresh') })).status, 200);
  assert.equal((await request('/conversations', { cookie: freshCookie })).status, 401);
  pass(currentCheck);
  audit.passed = true;
} catch (error) {
  audit.passed = false; audit.failedCheck = currentCheck; audit.errorType = error.name; audit.code = error.code || null;
  process.exitCode = 1;
} finally {
  await closePortalDatabase().catch(() => {});
  if (administrativeClient) {
    // Explicitly guard the destructive cleanup against the real application DB.
    if (connected && /^portfolio_qa_portal_[a-f0-9]{16}$/.test(testDatabase) && testDatabase !== process.env.MONGODB_DB) {
      try { await administrativeClient.db(testDatabase).dropDatabase(); audit.cleanedUp = true; }
      catch { audit.cleanupFailed = true; audit.passed = false; process.exitCode = 1; }
    }
    if (!connected) audit.cleanupNotNeeded = true;
    await administrativeClient.close().catch(() => {});
  }
  const output = resolve('../portfolio-audits/portal');
  await mkdir(output, { recursive: true });
  await writeFile(resolve(output, 'live-integration.json'), JSON.stringify(audit, null, 2) + '\n');
  console.log(JSON.stringify(audit, null, 2));
}
