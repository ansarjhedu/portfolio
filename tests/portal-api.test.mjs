import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import bcrypt from 'bcryptjs';
import { createPortalHandler } from '../server/portal-handler.mjs';
import { PortalError, validateUpload, MAX_FILE_SIZE } from '../server/portal-security.mjs';

const testPassword = 'Abcd12!?';
const ownerPasswordHash = await bcrypt.hash(testPassword, 12);
const cookies = response => [response.headers['Set-Cookie']].flat().filter(Boolean).map(value => value.split(';')[0]).filter(value => !value.endsWith('=')).join('; ');
const cookiePart = (cookie, name) => cookie.split('; ').find(value => value.startsWith(name + '=')) || '';

// Isolated handler tests: no environment files, email delivery, or database
// connections. The memory repository implements the persistence contract.
function harness(options = {}) {
  let timestamp = Date.parse('2026-11-25T18:00:00Z');
  const environment = {
    PORTAL_SESSION_SECRET: 'isolated-test-secret-with-more-than-thirty-two-characters',
    PORTAL_OWNER_EMAIL: 'owner@example.test',
    ...options.environment,
  };
  const challenges = new Map(), users = new Map(), sessions = new Map(), refreshTokens = new Map(), families = new Map();
  const conversations = new Map(), files = new Map(), messages = new Map(), rates = new Map();
  const deliveredCodes = [];
  const calls = [];
  const availability = { status: 'away', message: 'Leave a message.', updatedAt: null };
  const repository = {
    isConfigured: () => options.repositoryConfigured !== false,
    async consumeRate(key, limit, windowMs, now) {
      const bucket = key + ':' + Math.floor(now / windowMs);
      const count = (rates.get(bucket) || 0) + 1; rates.set(bucket, count);
      return count <= limit;
    },
    async reserveChallenge(record, now) {
      const previous = challenges.get(record._id);
      if (previous && +previous.nextSendAt > now) return false;
      challenges.set(record._id, { ...record }); return true;
    },
    async cancelChallenge(challengeId) {
      const record = [...challenges.values()].find(item => item.challengeId === challengeId);
      if (record) { record.used = true; delete record.codeHash; }
    },
    async consumeChallenge(challengeId, suppliedHash, now) {
      const record = [...challenges.values()].find(item => item.challengeId === challengeId);
      if (!record || record.used || record.attempts >= 5 || +record.expiresAt <= now) return null;
      const before = { ...record };
      record.attempts++;
      if (record.codeHash === suppliedHash) { record.used = true; delete record.codeHash; }
      return before;
    },
    async upsertUser(email, name, now) {
      if (!users.has(email)) users.set(email, { id: randomUUID(), email, name, role: 'client', authVersion: 0, emailVerifiedAt: new Date(now) });
      return { ...users.get(email) };
    },
    async findUserByEmail(email) { const user = users.get(email); return user ? { ...user } : null; },
    async createAuthSession({ family, access, refresh }) {
      families.set(family._id, { ...family }); sessions.set(access._id, { ...access }); refreshTokens.set(refresh._id, { ...refresh });
    },
    async findSession(id, now) {
      const access = sessions.get(id), family = families.get(access?.familyId);
      const user = [...users.values()].find(item => item.id === family?.userId);
      return access && +access.expiresAt > now && validFamily(family, user, now)
        ? { ...user, sessionFamilyId: family._id, sessionCreatedAt: family.createdAt } : null;
    },
    async rotateRefresh(id, { access, refresh }, now) {
      const previous = refreshTokens.get(id), family = families.get(previous?.familyId);
      const user = [...users.values()].find(item => item.id === family?.userId);
      if (!previous || !validFamily(family, user, now) || +previous.expiresAt <= now) return null;
      if (previous.usedAt) { family.revokedAt = new Date(now); return null; }
      previous.usedAt = new Date(now);
      const bind = value => ({ ...value, familyId: family._id, userId: user.id, expiresAt: new Date(Math.min(+value.expiresAt, +family.expiresAt)) });
      sessions.set(access._id, bind(access)); refreshTokens.set(refresh._id, bind(refresh));
      return { ...user, sessionFamilyId: family._id, sessionCreatedAt: family.createdAt, refreshExpiresAt: family.expiresAt };
    },
    async revokeFamilyByTokens(accessHash, refreshHash, now) {
      const ids = new Set([sessions.get(accessHash)?.familyId, refreshTokens.get(refreshHash)?.familyId]);
      for (const id of ids) if (families.has(id)) families.get(id).revokedAt = new Date(now);
    },
    async setUserPassword(id, expectedVersion, passwordHash, now) {
      const user = [...users.values()].find(item => item.id === id);
      if (!user || user.authVersion !== expectedVersion) return null;
      user.passwordHash = passwordHash; user.authVersion++; user.passwordChangedAt = new Date(now);
      for (const family of families.values()) if (family.userId === id) family.revokedAt = new Date(now);
      return { ...user };
    },
    async bootstrapOwnerPassword(email, passwordHash, now) {
      if (email !== environment.PORTAL_OWNER_EMAIL.toLowerCase()) throw new PortalError(403, 'Owner configuration does not match.');
      let user = users.get(email);
      if (!user) { user = { id: randomUUID(), email, name: 'Muhammad Ansar', authVersion: 0, emailVerifiedAt: new Date(now) }; users.set(email, user); }
      user.role = 'owner'; user.passwordHash = passwordHash; user.authVersion++;
      for (const family of families.values()) if (family.userId === user.id) family.revokedAt = new Date(now);
      return { ...user };
    },
    async migrateLegacyRoles() {
      for (const user of users.values()) {
        user.role = user.email === environment.PORTAL_OWNER_EMAIL.toLowerCase() ? 'owner' : 'client';
        user.authVersion ??= 0;
      }
    },
    async ensureConversation(user, now) {
      let conversation = [...conversations.values()].find(item => item.clientId === user.id);
      if (!conversation) {
        conversation = { _id: randomUUID(), clientId: user.id, client: { name: user.name, email: user.email }, updatedAt: new Date(now), archived: false };
        conversations.set(conversation._id, conversation);
      }
      return conversation;
    },
    async findConversation(id) { return conversations.get(id) || null; },
    async listConversations(user) {
      return [...conversations.values()].filter(item => user.role === 'owner' || item.clientId === user.id)
        .map(item => ({ id: item._id, client: item.client, unreadCount: 0, archived: item.archived }));
    },
    async listMessages(id) { calls.push(['listMessages', id]); return { messages: [...messages.values()].filter(item => item.conversationId === id) }; },
    async searchMessages(id, options) { calls.push(['searchMessages', id, options]); return { messages: [], hasMore: false, nextCursor: null }; },
    async messageContext(id, messageId) { calls.push(['messageContext', id, messageId]); return { messages: [], anchorId: messageId, hasBefore: false, hasAfter: false }; },
    async postMessage(conversation, user, body, attachmentIds, clientMessageId, now) {
      calls.push(['postMessage', conversation._id, user.role]);
      const existing = [...messages.values()].find(item => item.conversationId === conversation._id && item.senderId === user.id && item.clientMessageId === clientMessageId);
      if (existing) return existing;
      const attached = attachmentIds.map(id => files.get(id));
      if (attached.some(file => !file || file.metadata.conversationId !== conversation._id || file.metadata.uploaderId !== user.id || file.metadata.messageId)) {
        throw new PortalError(400, 'Some attachments are unavailable or already attached.');
      }
      const message = { id: randomUUID(), conversationId: conversation._id, senderId: user.id, body, senderRole: user.role,
        clientMessageId, createdAt: new Date(now), attachments: attachmentIds.map(id => ({ id })) };
      messages.set(message.id, message);
      attached.forEach(file => { file.metadata.messageId = message.id; });
      return message;
    },
    async countSharedFiles(id) {
      calls.push(['countSharedFiles', id]);
      return [...files.values()].filter(file => file.metadata.conversationId === id && file.metadata.messageId != null).length;
    },
    async resources(id) { calls.push(['resources', id]); return { files: [], links: [], fileCount: 0 }; },
    async markRead(id, role, cursor) { calls.push(['read', id, role, cursor]); return 0; },
    async archive(id, archived) { conversations.get(id).archived = archived; },
    async saveFile(conversationId, user, file) {
      const id = randomUUID();
      files.set(id, { _id: id, metadata: { conversationId, uploaderId: user.id, messageId: null, name: file.name, mimeType: file.mimeType }, buffer: file.buffer });
      return { id, name: file.name, mimeType: file.mimeType, size: file.size };
    },
    async findFile(id) { return files.get(id) || null; },
    async downloadFile(id) { calls.push(['download', id]); return files.get(id).buffer; },
    async getAvailability() { return { ...availability }; },
    async setAvailability(status, message, now) { Object.assign(availability, { status, message, updatedAt: new Date(now) }); return { ...availability }; },
    async heartbeat() { calls.push(['heartbeat']); },
  };
  function validFamily(family, user, now) {
    return Boolean(family && user && !family.revokedAt && +family.expiresAt > now && family.role === user.role && family.authVersion === user.authVersion);
  }
  const mailer = {
    isConfigured: () => options.mailerConfigured !== false,
    async sendCode(record) { if (options.mailFailure) throw new Error('private SMTP failure'); deliveredCodes.push(record); },
  };
  const handler = createPortalHandler({ environment, repository, mailer, now: () => timestamp,
    ...(options.notifications ? { notifications: options.notifications } : {}) });
  async function request(path, { method = 'GET', body, cookie, headers = {}, raw } = {}) {
    const serialized = raw ?? (body === undefined ? '' : JSON.stringify(body));
    const req = Readable.from(serialized ? [Buffer.from(serialized)] : []);
    req.url = '/api/portal' + path; req.method = method;
    req.headers = { host: '127.0.0.1:4173', origin: 'http://127.0.0.1:4173', 'content-type': 'application/json', ...headers };
    if (cookie) req.headers.cookie = cookie;
    req.socket = { encrypted: false, remoteAddress: '127.0.0.1' };
    const res = {
      headersSent: false,
      writeHead(status, responseHeaders) { this.status = status; this.headers = responseHeaders; this.headersSent = true; },
      end(value) { this.raw = value; this.body = this.headers['Content-Type']?.startsWith('application/json') ? JSON.parse(String(value)) : value; },
    };
    await handler(req, res); return res;
  }
  async function challenge(email = 'client@example.test', extra = {}) {
    const response = await request('/auth/request', { method: 'POST', body: { email, name: 'Test Client', ...extra } });
    assert.equal(response.status, 200);
    return { id: response.body.challengeId, code: deliveredCodes.at(-1).code, response };
  }
  async function login(email = 'client@example.test') {
    if (email.toLowerCase() === environment.PORTAL_OWNER_EMAIL.toLowerCase()) {
      await repository.bootstrapOwnerPassword(email.toLowerCase(), ownerPasswordHash, timestamp);
      const response = await request('/auth/login', { method: 'POST', body: { email, password: testPassword } });
      assert.equal(response.status, 200);
      return { ...response.body, cookie: cookies(response) };
    }
    const entry = await challenge(email);
    const response = await request('/auth/verify', { method: 'POST', body: { challengeId: entry.id, code: entry.code } });
    assert.equal(response.status, 200);
    return { ...response.body, cookie: cookies(response) };
  }
  return { request, challenge, login, environment, repository, challenges, deliveredCodes, users, sessions, refreshTokens, families, conversations, files, messages, calls,
    advance(ms) { timestamp += ms; } };
}

test('portal OTP creates a private client session without exposing code or raw session in storage', async () => {
  const h = harness();
  const challenge = await h.challenge();
  assert.equal(challenge.response.body.code, undefined);
  assert.equal(challenge.response.body.expiresIn, 600);
  assert.match(challenge.code, /^\d{6}$/);
  const response = await h.request('/auth/verify', { method: 'POST', body: { challengeId: challenge.id, code: challenge.code } });
  assert.equal(response.status, 200);
  assert.equal(response.body.user.role, 'client');
  assert(Array.isArray(response.headers['Set-Cookie']));
  assert(response.headers['Set-Cookie'].every(value => /HttpOnly; SameSite=Strict/.test(value)));
  assert(response.headers['Set-Cookie'].some(value => /portal_access=.*Path=\/api\/portal;/.test(value)));
  assert(response.headers['Set-Cookie'].some(value => /portal_refresh=.*Path=\/api\/portal\/auth;/.test(value)));
  const token = cookiePart(cookies(response), 'portal_access').split('=')[1];
  assert(![...h.sessions.keys()].some(value => value.includes(token)));
  assert([...h.sessions.values()].every(value => value.expiresAt > value.createdAt));
  assert(response.body.conversationId);
});

test('one correct OTP can be consumed only once, including concurrent verification', async () => {
  const h = harness(), entry = await h.challenge();
  const results = await Promise.all([1, 2].map(() => h.request('/auth/verify', { method: 'POST', body: { challengeId: entry.id, code: entry.code } })));
  assert.deepEqual(results.map(result => result.status).sort(), [200, 400]);
  assert.equal(h.sessions.size, 1);
});

test('expired codes and codes locked after five guesses cannot create sessions', async () => {
  const expired = harness(), entry = await expired.challenge();
  expired.advance(600001);
  assert.equal((await expired.request('/auth/verify', { method: 'POST', body: { challengeId: entry.id, code: entry.code } })).status, 400);
  assert.equal(expired.sessions.size, 0);
  const h = harness(), guess = await h.challenge();
  const wrong = guess.code === '111111' ? '222222' : '111111';
  for (let at = 0; at < 5; at++) assert.equal((await h.request('/auth/verify', { method: 'POST', body: { challengeId: guess.id, code: wrong } })).status, 400);
  assert.equal((await h.request('/auth/verify', { method: 'POST', body: { challengeId: guess.id, code: guess.code } })).status, 400);
  assert.equal(h.sessions.size, 0);
});

test('resend cooldown applies and replacement code invalidates the old challenge', async () => {
  const h = harness(), old = await h.challenge();
  assert.equal((await h.request('/auth/request', { method: 'POST', body: { email: 'client@example.test' } })).status, 429);
  h.advance(60001);
  const current = await h.challenge();
  assert.equal((await h.request('/auth/verify', { method: 'POST', body: { challengeId: old.id, code: old.code } })).status, 400);
  assert.equal((await h.request('/auth/verify', { method: 'POST', body: { challengeId: current.id, code: current.code } })).status, 200);
});

test('login fails closed without SMTP or signing setup and never returns provider secrets', async () => {
  for (const options of [{ mailerConfigured: false }, { environment: { PORTAL_SESSION_SECRET: 'short' } }, { mailFailure: true }]) {
    const h = harness(options);
    const response = await h.request('/auth/request', { method: 'POST', body: { email: 'client@example.test' } });
    assert.equal(response.status, 503);
    assert.equal(h.sessions.size, 0);
    assert(!JSON.stringify(response.body).includes('private SMTP failure'));
  }
});

test('request role fields cannot promote clients, and only configured owner with password grants owner access', async () => {
  const h = harness();
  assert.equal((await h.request('/auth/request', { method: 'POST', body: { email: 'client@example.test', role: 'owner' } })).status, 400);
  const client = await h.login();
  assert.equal(client.user.role, 'client');
  assert.equal((await h.request('/availability', { method: 'PUT', cookie: client.cookie, body: { status: 'available' } })).status, 403);
  const owner = await h.login('OWNER@example.test');
  assert.equal(owner.user.role, 'owner');
  assert.equal(owner.conversationId, null);
  assert.equal((await h.request('/availability', { method: 'PUT', cookie: owner.cookie, body: { status: 'available', message: 'Ready to chat' } })).status, 200);
  h.environment.PORTAL_OWNER_EMAIL = 'newowner@example.test';
  const previousOwner = await h.request('/availability', { method: 'PUT', cookie: owner.cookie, body: { status: 'available' } });
  assert.equal(previousOwner.status, 401);
});

test('HTTPS uses secure cookies; logout and server expiry invalidate sessions', async () => {
  const h = harness({ environment: { PORTAL_ORIGIN: 'https://portfolio.example.test' } });
  const headers = { origin: 'https://portfolio.example.test' };
  const start = await h.request('/auth/request', { method: 'POST', headers, body: { email: 'client@example.test' } });
  const verified = await h.request('/auth/verify', { method: 'POST', headers, body: { challengeId: start.body.challengeId, code: h.deliveredCodes.at(-1).code } });
  assert.equal(verified.status, 200);
  assert(verified.headers['Set-Cookie'].every(value => /; Secure/.test(value)));
  const cookie = cookies(verified);
  assert.equal((await h.request('/session', { headers, cookie })).body.authenticated, true);
  assert.equal((await h.request('/auth/logout', { method: 'POST', headers, cookie, body: {} })).status, 200);
  assert.equal((await h.request('/session', { headers, cookie })).body.authenticated, false);
  const expired = harness(), user = await expired.login();
  expired.advance(7 * 24 * 60 * 60 * 1000 + 1);
  assert.equal((await expired.request('/conversations', { cookie: user.cookie })).status, 401);
});

test('cross-origin or origin-less mutations are rejected before email or storage actions', async () => {
  for (const headers of [{ origin: 'https://attacker.example' }, { origin: 'null' }, { origin: undefined }, { 'sec-fetch-site': 'cross-site' }]) {
    const h = harness();
    assert.equal((await h.request('/auth/request', { method: 'POST', headers, body: { email: 'client@example.test' } })).status, 403);
    assert.equal(h.deliveredCodes.length, 0);
    assert.equal(h.challenges.size, 0);
  }
});

test('private conversation authorization covers messages, resources, read state, uploads, archive and downloads', async () => {
  const h = harness(), alice = await h.login('alice@example.test'), bob = await h.login('bob@example.test');
  const fileId = randomUUID();
  h.files.set(fileId, { _id: fileId, metadata: { conversationId: bob.conversationId, uploaderId: bob.user.id, messageId: randomUUID(), name: 'private.txt', mimeType: 'text/plain' }, buffer: Buffer.from('private') });
  for (const [action, method, body] of [
    ['messages', 'GET'], ['resources', 'GET'], ['file-count', 'GET'], ['search?q=notes', 'GET'], ['message-context?messageId=' + randomUUID(), 'GET'], ['read', 'POST', {}],
    ['messages', 'POST', { body: 'A valid message.' }], ['archive', 'POST', { archived: true }],
    ['files', 'POST', { name: 'brief.txt', type: 'text/plain', data: Buffer.from('brief').toString('base64') }],
  ]) assert.equal((await h.request('/conversations/' + bob.conversationId + '/' + action, { method, cookie: alice.cookie, body })).status, 404, action);
  assert.equal((await h.request('/files/' + fileId, { cookie: alice.cookie })).status, 404);
  assert.equal(h.calls.length, 0);
  assert.deepEqual((await h.request('/conversations', { cookie: alice.cookie })).body.conversations.map(item => item.id), [alice.conversationId]);
  const downloaded = await h.request('/files/' + fileId, { cookie: bob.cookie });
  assert.equal(downloaded.status, 200);
  assert.equal(String(downloaded.body), 'private');
  assert.match(downloaded.headers['Content-Disposition'], /^attachment;/);
  assert.equal(downloaded.headers['X-Content-Type-Options'], 'nosniff');
});

test('search and context are private to the matching client and owner, without read acknowledgments', async () => {
  const h = harness(), client = await h.login(), other = await h.login('other@example.test'), owner = await h.login('owner@example.test');
  const path = '/conversations/' + client.conversationId, messageId = randomUUID();
  const message = { id: messageId, body: 'Private notes https://example.test/product', senderRole: 'client', createdAt: new Date().toISOString(),
    attachments: [{ id: randomUUID(), name: 'project-notes.txt', uploaderId: client.user.id }] };
  h.repository.searchMessages = async (id, options) => { h.calls.push(['search', id, options.q]); return { messages: [message], hasMore: false, nextCursor: null }; };
  h.repository.messageContext = async (id, anchor) => {
    h.calls.push(['context', id, anchor]); if (anchor !== messageId) throw new PortalError(404, 'This message could not be found.');
    return { messages: [message], anchorId: anchor, hasBefore: false, hasAfter: false };
  };
  for (const suffix of ['/search?q=notes', '/message-context?messageId=' + messageId]) {
    assert.equal((await h.request(path + suffix)).status, 401);
    assert.equal((await h.request(path + suffix, { cookie: other.cookie })).status, 404);
    for (const cookie of [client.cookie, owner.cookie]) {
      const response = await h.request(path + suffix, { cookie }); assert.equal(response.status, 200);
      assert.equal(response.body.messages[0].body, message.body);
      assert.equal(response.body.messages[0].attachments[0].canDelete, true);
    }
  }
  assert.equal((await h.request(path + '/message-context?messageId=' + randomUUID(), { cookie: owner.cookie })).status, 404);
  assert.ok(h.calls.every(([type, id]) => ['search', 'context'].includes(type) && id === client.conversationId));
  assert.equal(h.calls.some(([type]) => type === 'read'), false);
});

test('search rejects unsupported query shapes and rate-limits search and context together', async () => {
  const h = harness(), client = await h.login(), path = '/conversations/' + client.conversationId;
  for (const suffix of ['/search?q=x', '/search?q=ok&q=other', '/search?q[$ne]=x', '/search?q=ok&limit=21', '/message-context?messageId=bad']) {
    assert.equal((await h.request(path + suffix, { cookie: client.cookie })).status, 400);
  }
  assert.equal(h.calls.length, 0);
  for (let index = 0; index < 60; index++) {
    const suffix = index % 2 ? '/search?q=notes' : '/message-context?messageId=' + randomUUID();
    assert.equal((await h.request(path + suffix, { cookie: client.cookie })).status, 200);
  }
  const limited = await h.request(path + '/search?q=notes', { cookie: client.cookie });
  assert.equal(limited.status, 429); assert.ok(limited.headers['Retry-After']);
  assert.equal(h.calls.length, 60);
});

test('shared-file counts require conversation access and exclude drafts and other clients', async () => {
  const h = harness(), client = await h.login(), other = await h.login('other@example.test'), owner = await h.login('owner@example.test');
  const path = '/conversations/' + client.conversationId + '/file-count';
  for (const metadata of [
    { conversationId: client.conversationId, messageId: randomUUID() },
    { conversationId: client.conversationId, messageId: randomUUID() },
    { conversationId: client.conversationId, messageId: null },
    { conversationId: client.conversationId },
    { conversationId: other.conversationId, messageId: randomUUID() },
  ]) h.files.set(randomUUID(), { metadata });
  assert.equal((await h.request(path)).status, 401);
  assert.equal((await h.request(path, { cookie: other.cookie })).status, 404);
  assert.equal(h.calls.filter(([action]) => action === 'countSharedFiles').length, 0);
  for (const cookie of [client.cookie, owner.cookie]) {
    const response = await h.request(path, { cookie });
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, { ok: true, fileCount: 2 });
  }
  assert.deepEqual(h.calls.filter(([action]) => action === 'countSharedFiles'), [
    ['countSharedFiles', client.conversationId], ['countSharedFiles', client.conversationId],
  ]);
});

test('file counts reject query filters without accessing the count repository', async () => {
  const h = harness(), client = await h.login();
  const path = '/conversations/' + client.conversationId + '/file-count';
  for (const query of ['?clientId=other', '?limit=500', '?filter[$ne]=null', '?limit=1&limit=2']) {
    assert.equal((await h.request(path + query, { cookie: client.cookie })).status, 400, query);
  }
  assert.equal(h.calls.filter(([action]) => action === 'countSharedFiles').length, 0);
});

test('shared-file totals remain accurate beyond the resources display cap', async () => {
  const h = harness(), client = await h.login();
  const files = Array.from({ length: 500 }, () => ({ id: randomUUID(), uploaderId: client.user.id }));
  h.repository.countSharedFiles = async id => { assert.equal(id, client.conversationId); return 723; };
  h.repository.resources = async id => { assert.equal(id, client.conversationId); return { files, links: [], fileCount: 723 }; };
  const path = '/conversations/' + client.conversationId;
  assert.equal((await h.request(path + '/file-count', { cookie: client.cookie })).body.fileCount, 723);
  const response = await h.request(path + '/resources', { cookie: client.cookie });
  assert.equal(response.status, 200);
  assert.equal(response.body.files.length, 500);
  assert.equal(response.body.fileCount, 723);
});

test('messages whitelist inputs, preserve plain text, and pass stable retry identifiers to storage', async () => {
  const h = harness(), client = await h.login();
  const path = '/conversations/' + client.conversationId + '/messages';
  for (const body of [
    { body: { $where: 'return true' } }, { body: 'hello', senderRole: 'owner' },
    { body: 'hello', role: 'owner' }, { body: 'hello', attachmentIds: [{ $ne: null }] },
    { body: 'hello', attachmentIds: [randomUUID(), randomUUID(), randomUUID(), randomUUID(), randomUUID(), randomUUID()] },
    { body: 'hello', clientMessageId: { $ne: null } }, { body: '' },
  ]) assert.equal((await h.request(path, { method: 'POST', cookie: client.cookie, body })).status, 400);
  const body = { body: 'Please review SELECT statements; <script>is inert text</script>', clientMessageId: randomUUID() };
  const first = await h.request(path, { method: 'POST', cookie: client.cookie, body });
  const retried = await h.request(path, { method: 'POST', cookie: client.cookie, body });
  assert.equal(first.status, 201); assert.equal(retried.status, 201);
  assert.equal(first.body.message.id, retried.body.message.id);
  assert.equal(first.body.message.senderRole, 'client');
  assert.equal(first.body.message.body, body.body);
  assert.equal(h.messages.size, 1);
});

test('unattached files stay private to their uploader until message attachment', async () => {
  const h = harness(), client = await h.login(), owner = await h.login('owner@example.test');
  const fileId = randomUUID();
  h.files.set(fileId, { _id: fileId, metadata: { conversationId: client.conversationId, uploaderId: client.user.id, messageId: null, name: 'draft.txt', mimeType: 'text/plain' }, buffer: Buffer.from('draft') });
  assert.equal((await h.request('/files/' + fileId, { cookie: owner.cookie })).status, 404);
  assert.equal((await h.request('/files/' + fileId, { cookie: client.cookie })).status, 200);
  const foreign = randomUUID();
  h.files.set(foreign, { _id: foreign, metadata: { conversationId: randomUUID(), uploaderId: client.user.id, messageId: null } });
  assert.equal((await h.request('/conversations/' + client.conversationId + '/messages', {
    method: 'POST', cookie: client.cookie, body: { body: 'message', attachmentIds: [foreign] },
  })).status, 400);
});

test('uploads require allowlisted extensions, canonical base64, matching signatures, and safe filenames', () => {
  const text = Buffer.from('A plain text brief.');
  assert.equal(validateUpload({ name: 'brief.txt', type: 'text/plain', data: text.toString('base64') }).size, text.length);
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]);
  assert.equal(validateUpload({ name: 'image.png', type: 'image/png', data: png.toString('base64') }).mimeType, 'image/png');
  assert.equal(validateUpload({ name: 'brief.pdf', type: 'application/pdf', data: Buffer.from('%PDF-1.7\nfixture').toString('base64') }).mimeType, 'application/pdf');
  for (const value of [
    { name: '../brief.txt', type: 'text/plain', data: text.toString('base64') },
    { name: 'C:\\brief.txt', type: 'text/plain', data: text.toString('base64') },
    { name: 'image.svg', type: 'image/svg+xml', data: Buffer.from('<svg/>').toString('base64') },
    { name: 'shell.html', type: 'text/html', data: Buffer.from('<script/>').toString('base64') },
    { name: 'image.png', type: 'image/png', data: text.toString('base64') },
    { name: 'image.png', type: 'text/plain', data: png.toString('base64') },
    { name: 'brief.txt', type: 'text/plain', data: '%%%=' },
    { name: 'brief.txt', type: 'text/plain', data: Buffer.from([0, 1, 2]).toString('base64') },
    { name: 'brief.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', data: Buffer.from('PK fake zip').toString('base64') },
    { name: 'brief.txt', type: 'text/plain', data: text.toString('base64'), role: 'owner' },
    { name: 'large.txt', type: 'text/plain', data: Buffer.alloc(MAX_FILE_SIZE + 1, 65).toString('base64') },
  ]) assert.throws(() => validateUpload(value), PortalError, value.name);
});

test('a client cannot archive its own conversation or change owner presence settings', async () => {
  const h = harness(), client = await h.login();
  assert.equal((await h.request('/conversations/' + client.conversationId + '/archive', {
    method: 'POST', cookie: client.cookie, body: { archived: true },
  })).status, 403);
  assert.equal(h.conversations.get(client.conversationId).archived, false);
  assert.equal((await h.request('/availability', { method: 'PUT', cookie: client.cookie, body: { status: 'available' } })).status, 403);
  assert.equal((await h.request('/presence', { method: 'POST', cookie: client.cookie, body: {} })).status, 200);
  assert(!h.calls.some(call => call[0] === 'heartbeat'));
});

test('owner session expires after eight hours and owner can access the scoped client inbox', async () => {
  const h = harness();
  const alice = await h.login('alice@example.test');
  const owner = await h.login('owner@example.test');
  const inbox = await h.request('/conversations', { cookie: owner.cookie });
  assert.equal(inbox.status, 200);
  assert.deepEqual(inbox.body.conversations.map(item => item.id), [alice.conversationId]);
  assert.equal((await h.request('/conversations/' + alice.conversationId + '/archive', {
    method: 'POST', cookie: owner.cookie, body: { archived: true },
  })).status, 200);
  h.advance(8 * 60 * 60 * 1000 + 1);
  assert.equal((await h.request('/conversations', { cookie: owner.cookie })).status, 401);
  assert.equal((await h.request('/auth/refresh', { method: 'POST', cookie: owner.cookie, body: {} })).status, 401);
});

test('email requests are rate limited by account and malformed JSON is never sent to mailer', async () => {
  const h = harness();
  const first = await h.challenge();
  h.advance(60001); await h.challenge();
  h.advance(60001); await h.challenge();
  h.advance(60001);
  const limited = await h.request('/auth/request', { method: 'POST', body: { email: 'client@example.test' } });
  assert.equal(limited.status, 429);
  assert.equal(h.deliveredCodes.length, 3);
  assert.equal(limited.headers['Retry-After'], '60');
  const malformed = harness();
  assert.equal((await malformed.request('/auth/request', { method: 'POST', raw: '{"email":' })).status, 400);
  assert.equal(malformed.deliveredCodes.length, 0);
  assert.equal((await malformed.request('/auth/request', { method: 'POST', body: { email: { $ne: null } } })).status, 400);
  assert.equal(malformed.deliveredCodes.length, 0);
});

test('read acknowledgments require a bounded compound cursor and reject operator payloads', async () => {
  const h = harness(), client = await h.login();
  const path = '/conversations/' + client.conversationId + '/read';
  for (const body of [{}, { cursor: { $gt: '' } }, { cursor: '2026-11-25T18:00:00.000Z' }, { cursor: 'x'.repeat(500) }, { cursor: null, role: 'owner' }]) {
    assert.equal((await h.request(path, { method: 'POST', cookie: client.cookie, body })).status, 400);
  }
  assert(!h.calls.some(call => call[0] === 'read'));
  const cursor = '2026-11-25T18:00:00.000Z|' + randomUUID();
  const response = await h.request(path, { method: 'POST', cookie: client.cookie, body: { cursor } });
  assert.equal(response.status, 200); assert.equal(response.body.unreadCount, 0);
  assert.equal(h.calls.at(-1)[3].createdAt.toISOString(), cursor.split('|')[0]);
  assert.equal(h.calls.at(-1)[3].id, cursor.split('|')[1]);
});

test('owner OTP is denied and password sign-in works independently of SMTP', async () => {
  const enabled = harness();
  const rejected = await enabled.request('/auth/request', { method: 'POST', body: { email: 'owner@example.test' } });
  assert.equal(rejected.status, 403); assert.equal(enabled.deliveredCodes.length, 0);
  const h = harness({ mailerConfigured: false });
  const owner = await h.login('owner@example.test');
  assert.equal(owner.user.role, 'owner'); assert.equal(owner.user.hasPassword, true);
  assert.equal((await h.request('/session', { cookie: owner.cookie })).body.authenticated, true);
  assert.equal((await h.request('/session')).body.passwordAvailable, true);
});

test('a valid legacy OTP challenge cannot create an owner passwordless session', async () => {
  const h = harness(), entry = await h.challenge();
  const record = [...h.challenges.values()].find(value => value.challengeId === entry.id);
  record.email = 'owner@example.test';
  const response = await h.request('/auth/verify', { method: 'POST', body: { challengeId: entry.id, code: entry.code } });
  assert.equal(response.status, 403); assert.equal(h.families.size, 0); assert.equal(h.sessions.size, 0);
});

test('password sign-in cannot register an unverified client or accept role and operator fields', async () => {
  const h = harness();
  for (const body of [
    { email: 'new@example.test', password: testPassword, role: 'owner' },
    { email: { $ne: null }, password: testPassword },
    { email: 'new@example.test', password: { $ne: null } },
    { email: 'new@example.test', password: testPassword, passwordHash: ownerPasswordHash },
    { email: 'new@example.test', password: testPassword, authVersion: 0 },
  ]) assert.equal((await h.request('/auth/login', { method: 'POST', body })).status, 400);
  const missing = await h.request('/auth/login', { method: 'POST', body: { email: 'new@example.test', password: testPassword } });
  assert.equal(missing.status, 401); assert.equal(h.users.size, 0); assert.equal(h.families.size, 0);
});

test('a verified client can set an eight-character mixed bcrypt password and return without another code', async () => {
  const h = harness(), client = await h.login();
  const created = await h.request('/auth/password', { method: 'POST', cookie: client.cookie, body: { password: testPassword } });
  assert.equal(created.status, 200); assert.equal(created.body.user.hasPassword, true);
  const stored = h.users.get(client.user.email);
  assert.match(stored.passwordHash, /^\$2[aby]\$12\$/);
  assert.notEqual(stored.passwordHash, testPassword); assert(await bcrypt.compare(testPassword, stored.passwordHash));
  assert(!JSON.stringify(created.body).includes('passwordHash'));
  assert(!JSON.stringify(created.body).includes(stored.passwordHash));
  assert.equal((await h.request('/conversations', { cookie: client.cookie })).status, 401, 'old access family revoked');
  assert.equal((await h.request('/auth/refresh', { method: 'POST', cookie: client.cookie, body: {} })).status, 401, 'old refresh family revoked');
  const passwordLogin = await h.request('/auth/login', { method: 'POST', body: { email: client.user.email, password: testPassword } });
  assert.equal(passwordLogin.status, 200); assert.equal(passwordLogin.body.conversationId, client.conversationId);
  assert.equal(h.deliveredCodes.length, 1, 'password login sends no code');
  assert.equal(h.conversations.size, 1, 'return login keeps original chat');
});

test('new passwords reject insufficient length or composition, controls, operators, and oversized UTF-8 input', async () => {
  const invalid = [
    'Abc12!?', '1234567!', 'Abcdefg!', 'Abcdef12', 'Abcdef1 ',
    'Abcd12!\u0000', 'Abcd12!\u007f', 'A1!' + 'a'.repeat(70), 'A1!' + 'é'.repeat(35),
    { $ne: null }, ['Abcdef12!'], null,
  ];
  for (const password of invalid) {
    const h = harness(), client = await h.login();
    const response = await h.request('/auth/password', { method: 'POST', cookie: client.cookie, body: { password } });
    assert.equal(response.status, 400, 'reject invalid password without exhausting the mutation rate limit');
    assert.equal(h.users.get(client.user.email).passwordHash, undefined);
  }
});

test('mixed Unicode passwords and the exact 72-byte bcrypt boundary remain usable', async () => {
  for (const password of ['École1!?', 'A1!' + 'a'.repeat(69), 'A1!a' + 'é'.repeat(34)]) {
    const h = harness(), client = await h.login();
    const created = await h.request('/auth/password', { method: 'POST', cookie: client.cookie, body: { password } });
    assert.equal(created.status, 200);
    const signedIn = await h.request('/auth/login', { method: 'POST', body: { email: client.user.email, password } });
    assert.equal(signedIn.status, 200); assert.equal(signedIn.body.conversationId, client.conversationId);
  }
});

test('existing password hashes can still sign in without satisfying the new creation policy', async () => {
  const h = harness(), client = await h.login(), legacyPassword = 'legacy-passphrase';
  h.users.get(client.user.email).passwordHash = await bcrypt.hash(legacyPassword, 12);
  const signedIn = await h.request('/auth/login', { method: 'POST', body: { email: client.user.email, password: legacyPassword } });
  assert.equal(signedIn.status, 200); assert.equal(signedIn.body.conversationId, client.conversationId);
  assert.equal(h.deliveredCodes.length, 1, 'existing password login sends no new verification code');
});

test('existing passwords require the current secret and password changes revoke other sessions', async () => {
  const h = harness(), client = await h.login();
  const first = await h.request('/auth/password', { method: 'POST', cookie: client.cookie, body: { password: testPassword } });
  const active = cookies(first);
  for (const body of [{ password: 'A different long password 2!' }, { password: 'A different long password 2!', currentPassword: 'wrong secret value' }]) {
    const response = await h.request('/auth/password', { method: 'POST', cookie: active, body });
    assert([400, 401, 403].includes(response.status));
  }
  const other = await h.request('/auth/login', { method: 'POST', body: { email: client.user.email, password: testPassword } });
  assert.equal(other.status, 200);
  const changed = await h.request('/auth/password', { method: 'POST', cookie: active, body: { password: 'A different long password 2!', currentPassword: testPassword } });
  assert.equal(changed.status, 200);
  assert.equal((await h.request('/conversations', { cookie: cookies(other) })).status, 401);
  assert.equal((await h.request('/auth/refresh', { method: 'POST', cookie: cookies(other), body: {} })).status, 401);
  assert.equal((await h.request('/conversations', { cookie: cookies(changed) })).status, 200);
});

test('expired access can refresh while rotation replay revokes the whole family', async () => {
  const h = harness(), client = await h.login();
  h.advance(15 * 60 * 1000 + 1);
  assert.equal((await h.request('/conversations', { cookie: client.cookie })).status, 401);
  const refreshed = await h.request('/auth/refresh', { method: 'POST', cookie: client.cookie, body: {} });
  assert.equal(refreshed.status, 200);
  const freshCookie = cookies(refreshed);
  assert.notEqual(cookiePart(freshCookie, 'portal_refresh'), cookiePart(client.cookie, 'portal_refresh'));
  assert.equal((await h.request('/conversations', { cookie: freshCookie })).status, 200);
  assert.equal((await h.request('/auth/refresh', { method: 'POST', cookie: client.cookie, body: {} })).status, 401);
  assert.equal((await h.request('/conversations', { cookie: freshCookie })).status, 401, 'replayed refresh invalidates rotated access');
  assert.equal((await h.request('/auth/refresh', { method: 'POST', cookie: freshCookie, body: {} })).status, 401);
});

test('refresh cannot extend the family absolute expiry and logout revokes refresh-only sessions', async () => {
  const h = harness(), client = await h.login();
  const expiry = +[...h.families.values()][0].expiresAt;
  h.advance(6 * 24 * 60 * 60 * 1000);
  const refresh = await h.request('/auth/refresh', { method: 'POST', cookie: client.cookie, body: {} });
  assert.equal(refresh.status, 200);
  assert.equal(+[...h.families.values()][0].expiresAt, expiry);
  h.advance(24 * 60 * 60 * 1000 + 1);
  assert.equal((await h.request('/auth/refresh', { method: 'POST', cookie: cookies(refresh), body: {} })).status, 401);
  const next = harness(), user = await next.login();
  const onlyRefresh = cookiePart(user.cookie, 'portal_refresh');
  const signedOut = await next.request('/auth/logout', { method: 'POST', cookie: onlyRefresh, body: {} });
  assert.equal(signedOut.status, 200);
  assert.equal((await next.request('/conversations', { cookie: user.cookie })).status, 401);
  assert.equal((await next.request('/auth/refresh', { method: 'POST', cookie: onlyRefresh, body: {} })).status, 401);
});

test('persisted role and auth-version changes invalidate both access and refresh credentials', async () => {
  for (const change of [user => { user.role = 'owner'; }, user => { user.authVersion++; }]) {
    const h = harness(), client = await h.login(); change(h.users.get(client.user.email));
    assert.equal((await h.request('/conversations', { cookie: client.cookie })).status, 401);
    assert.equal((await h.request('/auth/refresh', { method: 'POST', cookie: client.cookie, body: {} })).status, 401);
  }
});

test('cross-origin password, refresh, and login mutations never reach auth persistence', async () => {
  const h = harness(), client = await h.login();
  const sizes = [h.families.size, h.sessions.size, h.refreshTokens.size];
  for (const [path, body] of [['/auth/login', { email: client.user.email, password: testPassword }], ['/auth/refresh', {}], ['/auth/password', { password: testPassword }]]) {
    assert.equal((await h.request(path, { method: 'POST', cookie: client.cookie, headers: { origin: 'https://attacker.example' }, body })).status, 403);
  }
  assert.deepEqual([h.families.size, h.sessions.size, h.refreshTokens.size], sizes);
  assert.equal(h.users.get(client.user.email).passwordHash, undefined);
});

test('wrong passwords and unknown accounts share a generic failure and account attempts are bounded', async () => {
  const h = harness();
  await h.repository.bootstrapOwnerPassword('owner@example.test', ownerPasswordHash, Date.parse('2026-11-25T18:00:00Z'));
  const unknown = await h.request('/auth/login', { method: 'POST', body: { email: 'unknown@example.test', password: testPassword } });
  const wrong = await h.request('/auth/login', { method: 'POST', body: { email: 'owner@example.test', password: 'The wrong isolated password!' } });
  assert.equal(unknown.status, 401); assert.equal(wrong.status, 401); assert.equal(unknown.body.message, wrong.body.message);
  for (let attempt = 1; attempt < 8; attempt++) {
    assert.equal((await h.request('/auth/login', { method: 'POST', body: { email: 'owner@example.test', password: 'The wrong isolated password!' } })).status, 401);
  }
  const blocked = await h.request('/auth/login', { method: 'POST', body: { email: 'owner@example.test', password: testPassword } });
  assert.equal(blocked.status, 429); assert.equal(h.families.size, 0);
});

test('inquiry inbox and storage management require a persisted owner session', async () => {
  const h = harness(), client = await h.login(), owner = await h.login('owner@example.test');
  let accesses = 0;
  h.repository.listInquiries = async options => { accesses++; return { items: [], counts: { new: 0 }, nextCursor: null, options }; };
  h.repository.storageSummary = async () => { accesses++; return { totalFiles: 0 }; };
  for (const path of ['/inquiries', '/storage']) {
    assert.equal((await h.request(path)).status, 401);
    assert.equal((await h.request(path, { cookie: client.cookie })).status, 403);
    assert.equal(accesses, 0);
  }
  const listed = await h.request('/inquiries?status=all&limit=10', { cookie: owner.cookie });
  assert.equal(listed.status, 200); assert.equal(listed.body.options.status, 'all'); assert.equal(listed.body.options.limit, 10);
  assert.equal((await h.request('/storage', { cookie: owner.cookie })).status, 200);
  for (const query of ['?status=owner', '?limit=10000', '?status=new&status=all', '?role=owner', '?cursor=%7B%22%24ne%22%3Anull%7D']) {
    assert.equal((await h.request('/inquiries' + query, { cookie: owner.cookie })).status, 400);
  }
  assert.equal(accesses, 2);
});

test('inquiry mutations validate status, confirmation, origin, and fields before storage', async () => {
  const h = harness(), client = await h.login(), owner = await h.login('owner@example.test'), inquiryId = randomUUID();
  const writes = [];
  h.repository.setInquiryStatus = async (id, status) => { writes.push([id, status]); return { id, status }; };
  h.repository.deleteInquiry = async id => { writes.push(['delete', id]); return { deleted: true }; };
  const statusPath = '/inquiries/' + inquiryId + '/status', deletePath = '/inquiries/' + inquiryId + '/delete';
  assert.equal((await h.request(statusPath, { method: 'POST', cookie: client.cookie, body: { status: 'read' } })).status, 403);
  for (const body of [{ status: { $ne: null } }, { status: 'owner' }, { status: 'read', role: 'owner' }]) {
    assert.equal((await h.request(statusPath, { method: 'POST', cookie: owner.cookie, body })).status, 400);
  }
  for (const body of [{}, { confirm: 'true' }, { confirm: true, extra: 1 }]) {
    assert.equal((await h.request(deletePath, { method: 'POST', cookie: owner.cookie, body })).status, 400);
  }
  assert.equal((await h.request(deletePath, { method: 'POST', cookie: owner.cookie, body: { confirm: true }, headers: { origin: 'https://other.example' } })).status, 403);
  assert.equal(writes.length, 0);
  assert.equal((await h.request(statusPath, { method: 'POST', cookie: owner.cookie, body: { status: 'read' } })).status, 200);
  assert.equal((await h.request(deletePath, { method: 'POST', cookie: owner.cookie, body: { confirm: true } })).status, 200);
  assert.equal(writes.length, 2);
});

test('file deletion is limited to the owner or its uploader within the authorized conversation', async () => {
  const h = harness(), a = await h.login(), b = await h.login('other@example.test'), owner = await h.login('owner@example.test');
  const fileId = randomUUID(), ownerFile = randomUUID(), writes = [];
  h.files.set(fileId, { _id: fileId, metadata: { conversationId: a.conversationId, uploaderId: a.user.id } });
  h.files.set(ownerFile, { _id: ownerFile, metadata: { conversationId: a.conversationId, uploaderId: owner.user.id } });
  h.repository.deleteFile = async (id, user) => { writes.push([id, user.id]); return { deleted: true, freedBytes: 12 }; };
  const erase = (id, cookie, body = { confirm: true }) => h.request('/files/' + id + '/delete', { method: 'POST', cookie, body });
  assert.equal((await erase(fileId, b.cookie)).status, 404);
  assert.equal((await erase(ownerFile, a.cookie)).status, 404);
  assert.equal((await erase(fileId, a.cookie, {})).status, 400); assert.equal(writes.length, 0);
  assert.equal((await erase(fileId, a.cookie)).status, 200);
  assert.equal((await erase(ownerFile, owner.cookie)).status, 200); assert.equal(writes.length, 2);
});

test('abandoned-upload cleanup is confirmed, bounded, and owner-only', async () => {
  const h = harness(), client = await h.login(), owner = await h.login('owner@example.test');
  const calls = []; h.repository.cleanupAbandonedUploads = async options => { calls.push(options); return { deletedFiles: 1, freedBytes: 12 }; };
  const clean = (cookie, body) => h.request('/storage/cleanup', { method: 'POST', cookie, body });
  assert.equal((await clean(client.cookie, { confirm: true })).status, 403);
  assert.equal((await clean(owner.cookie, {})).status, 400); assert.equal(calls.length, 0);
  assert.equal((await clean(owner.cookie, { confirm: true })).status, 200); assert.equal(calls[0].limit, 100);
});

test('an outbox failure never turns a committed message into a failed send', async () => {
  const notifications = { async enqueueMessage() { throw new Error('private queue connection failure'); }, isEnabled: () => true };
  const h = harness({ notifications }), client = await h.login();
  const result = await h.request('/conversations/' + client.conversationId + '/messages', { method: 'POST', cookie: client.cookie, body: { body: 'The acknowledged message survives an alert outage.', clientMessageId: randomUUID() } });
  assert.equal(result.status, 201); assert.equal(h.messages.size, 1); assert(!JSON.stringify(result.body).includes('private'));
});
