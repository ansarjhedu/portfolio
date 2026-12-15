import { createPortalMailer } from './portal-mailer.mjs';
export { createPortalMailer } from './portal-mailer.mjs';
import { randomInt, randomUUID } from 'node:crypto';
import { createPortalRepository } from './portal-store.mjs';
import { validateProjectOperation } from './project-workspace.mjs';
import { parseCursor } from './portal-cursor.mjs';
import { parseMessageSearch, parseMessageContext } from './portal-search.mjs';
import { createNotificationService } from './notification-outbox.mjs';
import { ACCESS_SECONDS, refreshSeconds, validatePassword, hashPassword, checkPassword, authCookie, authToken } from './portal-auth.mjs';
import { PortalError, canonicalEmail, plainText, exactObject, hashSecret, randomToken, sameHash,
  readPortalJson, requestIsSameOrigin, clientAddress, secureRequest, sessionCookie,
  validateUpload, uuidPattern, MAX_FILE_SIZE } from './portal-security.mjs';

const responseHeaders = {
  'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; sandbox",
};
function json(response, status, body, headers = {}) {
  response.writeHead(status, { ...responseHeaders, ...headers }); response.end(JSON.stringify(body));
}
const away = () => ({ status: 'away', message: 'Leave a message. I’ll reply when I’m back.', updatedAt: null });
function id(value) { if (!uuidPattern.test(value || '')) throw new PortalError(404, 'This conversation could not be found.'); return value; }
export function createPortalHandler({ environment = process.env, repository = createPortalRepository(environment),
  mailer = createPortalMailer(environment), now = Date.now,
  notifications = createNotificationService({ environment, now }) } = {}) {
  const ownerEmail = () => canonicalEmail(environment.PORTAL_OWNER_EMAIL || 'ansarjhedu@gmail.com');
  const secret = () => environment.PORTAL_SESSION_SECRET || '';
  const signingReady = () => secret().length >= 32;
  const passwordReady = () => signingReady() && Boolean(ownerEmail()) && repository.isConfigured();
  const emailReady = () => passwordReady() && mailer.isConfigured();
  const validIdentity = user => Boolean(user && !user.disabled && user.emailVerifiedAt &&
    ((user.role === 'owner' && user.email === ownerEmail()) || (user.role === 'client' && user.email !== ownerEmail())));
  const publicUser = user => ({ id: user.id, email: user.email,
    name: user.role === 'owner' ? 'Muhammad Ansar' : user.name, role: user.role, hasPassword: Boolean(user.passwordHash) });
  async function identity(request) {
    if (!signingReady() || !repository.isConfigured()) return null;
    const token = authToken(request, 'portal_access');
    if (!token) return null;
    const user = await repository.findSession(hashSecret(secret(), 'access:' + token), now());
    if (!validIdentity(user)) return null;
    if (user.role === 'owner' && user.sessionCreatedAt && now() - new Date(user.sessionCreatedAt).getTime() >= 8 * 60 * 60 * 1000) return null;
    return user;
  }
  const tokenHash = (request, name, kind) => {
    const token = authToken(request, name); return token ? hashSecret(secret(), kind + ':' + token) : undefined;
  };
  function tokenRecords(user, familyId, expiresAt) {
    const accessToken = randomToken(), refreshToken = randomToken();
    const common = { familyId, userId: user?.id, createdAt: new Date(now()) };
    return { accessToken, refreshToken,
      access: { ...common, _id: hashSecret(secret(), 'access:' + accessToken), expiresAt: new Date(Math.min(now() + ACCESS_SECONDS * 1000, +expiresAt)) },
      refresh: { ...common, _id: hashSecret(secret(), 'refresh:' + refreshToken), expiresAt, usedAt: null } };
  }
  function tokenCookies(tokens, refreshExpiresAt, request) {
    const secure = secureRequest(request, environment);
    const remaining = Math.max(0, (+refreshExpiresAt - now()) / 1000);
    return [authCookie('portal_access', tokens.accessToken, Math.min(ACCESS_SECONDS, remaining), secure),
      authCookie('portal_refresh', tokens.refreshToken, remaining, secure), sessionCookie('', 0, secure)];
  }
  function clearCookies(request) {
    const secure = secureRequest(request, environment);
    return [authCookie('portal_access', '', 0, secure), authCookie('portal_refresh', '', 0, secure), sessionCookie('', 0, secure)];
  }
  async function issue(user, request) {
    if (!validIdentity(user)) throw new PortalError(401, 'Sign in again to continue.');
    const family = { _id: randomUUID(), userId: user.id, role: user.role, authVersion: user.authVersion || 0,
      createdAt: new Date(now()), expiresAt: new Date(now() + refreshSeconds(user.role) * 1000), revokedAt: null };
    const tokens = tokenRecords(user, family._id, family.expiresAt);
    await repository.createAuthSession({ family, access: tokens.access, refresh: tokens.refresh });
    return tokenCookies(tokens, family.expiresAt, request);
  }
  async function signedInPayload(user) {
    const conversation = user.role === 'client' ? await repository.ensureConversation(user, now()) : null;
    return { ok: true, authenticated: true, user: publicUser(user), conversationId: conversation?._id || null,
      availability: await getAvailability(), authAvailable: emailReady(), passwordAvailable: passwordReady() };
  }
  async function rate(request, key, limit, windowMs) {
    if (!await repository.consumeRate(hashSecret(secret(), key), limit, windowMs, now())) throw new PortalError(429, 'Please wait a moment before trying again.');
  }
  async function getAvailability() { return repository.isConfigured() ? repository.getAvailability(now()) : away(); }
  async function authorizedConversation(conversationId, user) {
    const conversation = await repository.findConversation(id(conversationId));
    if (!conversation || (user.role !== 'owner' && conversation.clientId !== user.id)) throw new PortalError(404, 'This conversation could not be found.');
    return conversation;
  }
  const withFilePermissions = (file, user) => ({ ...file, canDelete: user.role === 'owner'
    || file.uploaderId === user.id || (!file.uploaderId && file.senderRole === 'client' && user.role === 'client') });
  const withMessagePermissions = (message, user) => ({ ...message,
    attachments: (message.attachments || []).map(file => withFilePermissions(file, user)) });
  return async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      const path = url.pathname.replace(/\/$/, '');
      if (!path.startsWith('/api/portal')) throw new PortalError(404, 'Endpoint not found.');
      if (!requestIsSameOrigin(request, environment)) throw new PortalError(403, 'Please use this workspace to make the request.');
      if (request.method === 'GET' && path === '/api/portal/session') {
        const user = await identity(request);
        let conversation;
        if (user?.role === 'client') conversation = await repository.ensureConversation(user, now());
        json(response, 200, { ok: true, authenticated: Boolean(user), user: user ? publicUser(user) : null,
          conversationId: conversation?._id || null, availability: await getAvailability(), authAvailable: emailReady(), passwordAvailable: passwordReady(),
          notificationsEnabled: Boolean(notifications.isEnabled?.()) }); return;
      }
      if (request.method === 'GET' && path === '/api/portal/availability') {
        json(response, 200, { ok: true, availability: await getAvailability(), authAvailable: emailReady(), passwordAvailable: passwordReady() }); return;
      }
      if (request.method === 'POST' && path === '/api/portal/auth/request') {
        if (!emailReady()) throw new PortalError(503, 'Email verification is not available yet. Please use the quick contact form.');
        const body = exactObject(await readPortalJson(request), ['email', 'name']);
        const email = canonicalEmail(body.email);
        if (!email) throw new PortalError(400, 'Enter a valid email address.');
        if (email === ownerEmail()) throw new PortalError(403, 'The owner signs in with a password.');
        const name = body.name === undefined || body.name === '' ? email.split('@')[0] : plainText(body.name, { min: 2, max: 100, multiline: false });
        await rate(request, 'auth-ip:' + clientAddress(request, environment), 10, 15 * 60 * 1000);
        await rate(request, 'auth-email:' + email, 3, 15 * 60 * 1000);
        const challengeId = randomUUID();
        const code = String(randomInt(100000, 1000000));
        const record = { _id: hashSecret(secret(), 'email:' + email), email, name, challengeId,
          codeHash: hashSecret(secret(), 'otp:' + challengeId + ':' + code), attempts: 0, used: false,
          expiresAt: new Date(now() + 10 * 60 * 1000), nextSendAt: new Date(now() + 60 * 1000) };
        if (!await repository.reserveChallenge(record, now())) throw new PortalError(429, 'Wait 60 seconds before requesting another code.');
        try { await mailer.sendCode({ email, code }); }
        catch { await repository.cancelChallenge(challengeId); throw new PortalError(503, 'The code could not be sent. Please try again later or use the quick contact form.'); }
        json(response, 200, { ok: true, challengeId, expiresIn: 600, resendAfter: 60 }); return;
      }
      if (request.method === 'POST' && path === '/api/portal/auth/verify') {
        if (!emailReady()) throw new PortalError(503, 'Email verification is temporarily unavailable.');
        const body = exactObject(await readPortalJson(request), ['challengeId', 'code']);
        if (!uuidPattern.test(body.challengeId || '') || typeof body.code !== 'string' || !/^\d{6}$/.test(body.code)) throw new PortalError(400, 'Enter the six-digit code from your email.');
        await rate(request, 'verify-ip:' + clientAddress(request, environment), 30, 15 * 60 * 1000);
        const suppliedHash = hashSecret(secret(), 'otp:' + body.challengeId + ':' + body.code);
        const challenge = await repository.consumeChallenge(body.challengeId, suppliedHash, now());
        if (!challenge || !sameHash(challenge.codeHash, suppliedHash)) throw new PortalError(400, 'This code is invalid or expired. Request a new code if needed.');
        if (challenge.email === ownerEmail()) throw new PortalError(403, 'The owner signs in with a password.');
        const user = await repository.upsertUser(challenge.email, challenge.name, now());
        const cookies = await issue(user, request);
        json(response, 200, await signedInPayload(user), { 'Set-Cookie': cookies }); return;
      }
      if (request.method === 'POST' && path === '/api/portal/auth/login') {
        if (!passwordReady()) throw new PortalError(503, 'Sign-in is temporarily unavailable.');
        const body = exactObject(await readPortalJson(request), ['email', 'password']);
        const email = canonicalEmail(body.email);
        if (!email || typeof body.password !== 'string' || !body.password || Buffer.byteLength(body.password, 'utf8') > 72) throw new PortalError(400, 'Enter a valid email address and password.');
        await rate(request, 'login-ip:' + clientAddress(request, environment), 20, 15 * 60 * 1000);
        await rate(request, 'login-email:' + email, 8, 15 * 60 * 1000);
        const user = await repository.findUserByEmail(email);
        const matches = await checkPassword(body.password, user?.passwordHash);
        if (!matches || !validIdentity(user)) throw new PortalError(401, 'The email or password is incorrect.');
        const cookies = await issue(user, request);
        json(response, 200, await signedInPayload(user), { 'Set-Cookie': cookies }); return;
      }
      if (request.method === 'POST' && path === '/api/portal/auth/refresh') {
        if (!passwordReady()) throw new PortalError(503, 'Sign-in is temporarily unavailable.');
        exactObject(await readPortalJson(request), []);
        await rate(request, 'refresh-ip:' + clientAddress(request, environment), 60, 15 * 60 * 1000);
        const oldHash = tokenHash(request, 'portal_refresh', 'refresh');
        if (!oldHash) { json(response, 401, { ok: false, message: 'Sign in again to continue.' }, { 'Set-Cookie': clearCookies(request) }); return; }
        const tokens = tokenRecords(null, null, new Date(now() + 7 * 24 * 60 * 60 * 1000));
        const user = await repository.rotateRefresh(oldHash, { access: tokens.access, refresh: tokens.refresh }, now());
        if (!validIdentity(user)) { json(response, 401, { ok: false, message: 'Sign in again to continue.' }, { 'Set-Cookie': clearCookies(request) }); return; }
        json(response, 200, await signedInPayload(user), { 'Set-Cookie': tokenCookies(tokens, user.refreshExpiresAt, request) }); return;
      }
      if (request.method === 'POST' && path === '/api/portal/auth/logout') {
        exactObject(await readPortalJson(request), []);
        if (passwordReady()) await repository.revokeFamilyByTokens(tokenHash(request, 'portal_access', 'access'), tokenHash(request, 'portal_refresh', 'refresh'), now());
        json(response, 200, { ok: true }, { 'Set-Cookie': clearCookies(request) }); return;
      }
      const user = await identity(request);
      if (!user) throw new PortalError(401, 'Verify your email to open your private workspace.');
      if (!['GET', 'POST', 'PUT'].includes(request.method)) throw new PortalError(405, 'This method is not supported.');
      if (request.method !== 'GET') await rate(request, 'mutations:' + user.id, 90, 60 * 1000);
      if (path === '/api/portal/auth/password' && request.method === 'POST') {
        const body = exactObject(await readPortalJson(request), ['password', 'currentPassword']);
        validatePassword(body.password);
        if (body.currentPassword !== undefined && typeof body.currentPassword !== 'string') throw new PortalError(400, 'Enter your current password as text.');
        await rate(request, 'password:' + user.id, 5, 15 * 60 * 1000);
        if (user.passwordHash && !await checkPassword(body.currentPassword, user.passwordHash)) throw new PortalError(403, 'Your current password is incorrect.');
        const updated = await repository.setUserPassword(user.id, user.authVersion || 0, await hashPassword(body.password), now());
        const cookies = await issue(updated, request);
        json(response, 200, await signedInPayload(updated), { 'Set-Cookie': cookies }); return;
      }
      if (path === '/api/portal/inquiries' && request.method === 'GET') {
        if (user.role !== 'owner') throw new PortalError(403, 'Only Ansar can view inquiries.');
        const keys = [...url.searchParams.keys()];
        if (keys.some(key => !['status', 'cursor', 'limit'].includes(key)) || keys.length !== new Set(keys).size) throw new PortalError(400, 'Choose supported inquiry filters.');
        const status = url.searchParams.get('status') || 'new';
        const limit = Number(url.searchParams.get('limit') || 25);
        if (!['new', 'read', 'archived', 'all'].includes(status) || !Number.isInteger(limit) || limit < 1 || limit > 50) throw new PortalError(400, 'Choose a valid inquiry filter and a limit from 1 to 50.');
        const cursor = parseCursor(url.searchParams.get('cursor'));
        json(response, 200, { ok: true, ...await repository.listInquiries({ status, cursor, limit }) }); return;
      }
      const inquiryRoute = path.match(/^\/api\/portal\/inquiries\/([^/]+)\/(status|delete)$/);
      if (inquiryRoute && request.method === 'POST') {
        if (user.role !== 'owner') throw new PortalError(403, 'Only Ansar can manage inquiries.');
        const inquiryId = id(inquiryRoute[1]);
        if (inquiryRoute[2] === 'status') {
          const body = exactObject(await readPortalJson(request), ['status']);
          if (!['new', 'read', 'archived'].includes(body.status)) throw new PortalError(400, 'Choose new, read, or archived.');
          json(response, 200, { ok: true, inquiry: await repository.setInquiryStatus(inquiryId, body.status, now()) }); return;
        }
        const body = exactObject(await readPortalJson(request), ['confirm']);
        if (body.confirm !== true) throw new PortalError(400, 'Confirm that you want to delete this inquiry.');
        json(response, 200, { ok: true, ...await repository.deleteInquiry(inquiryId) }); return;
      }
      if (path === '/api/portal/storage' && request.method === 'GET') {
        if (user.role !== 'owner') throw new PortalError(403, 'Only Ansar can view storage usage.');
        json(response, 200, { ok: true, storage: await repository.storageSummary(now()), notifications: await notifications.status() }); return;
      }
      if (path === '/api/portal/storage/cleanup' && request.method === 'POST') {
        if (user.role !== 'owner') throw new PortalError(403, 'Only Ansar can clean up storage.');
        const body = exactObject(await readPortalJson(request), ['confirm']);
        if (body.confirm !== true) throw new PortalError(400, 'Confirm that you want to remove abandoned uploads.');
        await rate(request, 'cleanup:' + user.id, 5, 60 * 1000);
        json(response, 200, { ok: true, ...await repository.cleanupAbandonedUploads({ now: now(), limit: 100 }) }); return;
      }
      const deleteFileRoute = path.match(/^\/api\/portal\/files\/([^/]+)\/delete$/);
      if (deleteFileRoute && request.method === 'POST') {
        const body = exactObject(await readPortalJson(request), ['confirm']);
        if (body.confirm !== true) throw new PortalError(400, 'Confirm that you want to delete this file.');
        const fileId = id(deleteFileRoute[1]);
        const file = await repository.findFile(fileId);
        if (!file) throw new PortalError(404, 'This file could not be found.');
        await authorizedConversation(file.metadata.conversationId, user);
        if (user.role !== 'owner' && file.metadata.uploaderId !== user.id) throw new PortalError(404, 'This file could not be found.');
        json(response, 200, { ok: true, ...await repository.deleteFile(fileId, user) }); return;
      }
      if (path === '/api/portal/conversations' && request.method === 'GET') {
        json(response, 200, { ok: true, conversations: await repository.listConversations(user) }); return;
      }
      if (path === '/api/portal/availability' && request.method === 'PUT') {
        if (user.role !== 'owner') throw new PortalError(403, 'Only Ansar can change availability.');
        const body = exactObject(await readPortalJson(request), ['status', 'message']);
        if (!['available', 'away', 'busy'].includes(body.status)) throw new PortalError(400, 'Choose available, away, or busy.');
        const message = body.message === undefined ? '' : plainText(body.message, { max: 180, multiline: false });
        json(response, 200, { ok: true, availability: await repository.setAvailability(body.status, message, now()) }); return;
      }
      if (path === '/api/portal/presence' && request.method === 'POST') {
        if (user.role === 'owner') await repository.heartbeat(now());
        json(response, 200, { ok: true, availability: await getAvailability() }); return;
      }
      const fileRoute = path.match(/^\/api\/portal\/files\/([^/]+)$/);
      if (fileRoute && request.method === 'GET') {
        const file = await repository.findFile(id(fileRoute[1]));
        if (!file) throw new PortalError(404, 'This file could not be found.');
        await authorizedConversation(file.metadata.conversationId, user);
        if (!file.metadata.messageId && file.metadata.uploaderId !== user.id) throw new PortalError(404, 'This file could not be found.');
        const content = await repository.downloadFile(file._id);
        const name = file.metadata.name.replace(/[\r\n]/g, '');
        response.writeHead(200, { ...responseHeaders, 'Content-Type': file.metadata.mimeType,
          'Content-Length': content.length, 'Content-Disposition': 'attachment; filename="attachment"; filename*=UTF-8\'\'' + encodeURIComponent(name) });
        response.end(content); return;
      }
      const conversationRoute = path.match(/^\/api\/portal\/conversations\/([^/]+)\/(messages|resources|file-count|files|read|archive|project|search|message-context)$/);
      if (conversationRoute) {
        const conversation = await authorizedConversation(conversationRoute[1], user);
        const action = conversationRoute[2];
        if (action === 'search' && request.method === 'GET') {
          const options = parseMessageSearch(url.searchParams);
          await rate(request, 'message-search:' + user.id, 60, 60 * 1000);
          const result = await repository.searchMessages(conversation._id, options);
          json(response, 200, { ok: true, ...result, messages: result.messages.map(message => withMessagePermissions(message, user)) }); return;
        }
        if (action === 'message-context' && request.method === 'GET') {
          const messageId = parseMessageContext(url.searchParams);
          await rate(request, 'message-search:' + user.id, 60, 60 * 1000);
          const result = await repository.messageContext(conversation._id, messageId);
          json(response, 200, { ok: true, ...result, messages: result.messages.map(message => withMessagePermissions(message, user)) }); return;
        }
        if (action === 'file-count' && request.method === 'GET') {
          if ([...url.searchParams].length) throw new PortalError(400, 'File counts do not accept query filters.');
          json(response, 200, { ok: true, fileCount: await repository.countSharedFiles(conversation._id) }); return;
        }
        if (action === 'project' && request.method === 'GET') {
          if ([...url.searchParams].length) throw new PortalError(400, 'Project details do not accept query filters.');
          json(response, 200, { ok: true, project: await repository.getProjectWorkspace(conversation._id, user) }); return;
        }
        if (action === 'project' && request.method === 'POST') {
          const input = validateProjectOperation(await readPortalJson(request));
          await rate(request, 'project:' + user.id, 30, 60 * 1000);
          const project = await repository.updateProjectWorkspace(conversation._id, user, input, now());
          const event = project.history.at(-1);
          try { await notifications.enqueueProject({ conversationId: conversation._id, eventId: event.id,
            senderRole: user.role, clientEmail: conversation.client.email }); } catch {}
          json(response, 200, { ok: true, project }); return;
        }
        if (action === 'messages' && request.method === 'GET') {
          const limit = Number(url.searchParams.get('limit') || 100);
          if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new PortalError(400, 'Choose a message limit from 1 to 100.');
          const after = parseCursor(url.searchParams.get('after')), before = parseCursor(url.searchParams.get('before'));
          if (after && before) throw new PortalError(400, 'Use one message cursor at a time.');
          const result = await repository.listMessages(conversation._id, { after, before, limit });
          json(response, 200, { ok: true, ...result, messages: result.messages.map(message => withMessagePermissions(message, user)) }); return;
        }
        if (action === 'messages' && request.method === 'POST') {
          const body = exactObject(await readPortalJson(request), ['body', 'attachmentIds', 'clientMessageId']);
          const text = plainText(body.body === undefined ? '' : body.body);
          const attachments = body.attachmentIds === undefined ? [] : body.attachmentIds;
          if (!Array.isArray(attachments) || attachments.length > 5 || attachments.some(value => typeof value !== 'string' || !uuidPattern.test(value))
            || new Set(attachments).size !== attachments.length) throw new PortalError(400, 'Attach up to five valid files.');
          if (!text && !attachments.length) throw new PortalError(400, 'Write a message or attach a file.');
          const clientMessageId = body.clientMessageId === undefined ? randomUUID() : body.clientMessageId;
          if (!uuidPattern.test(clientMessageId || '')) throw new PortalError(400, 'The message reference is invalid.');
          const message = await repository.postMessage(conversation, user, text, attachments, clientMessageId, now());
          // Persist the alert before returning. If enqueue fails, the message's
          // atomic notificationPending marker lets the worker reconcile it.
          // A stored message must still be acknowledged as a successful send.
          try { await notifications.enqueueMessage({ conversationId: conversation._id, messageId: message.id,
            senderRole: user.role, clientEmail: conversation.client.email }); } catch {}
          json(response, 201, { ok: true, message: withMessagePermissions(message, user) }); return;
        }
        if (action === 'resources' && request.method === 'GET') {
          const result = await repository.resources(conversation._id);
          json(response, 200, { ok: true, ...result, files: result.files.map(file => withFilePermissions(file, user)) }); return;
        }
        if (action === 'read' && request.method === 'POST') {
          const body = exactObject(await readPortalJson(request), ['cursor']);
          const cursor = parseCursor(body.cursor);
          if (!cursor) throw new PortalError(400, 'Choose the last message you have received.');
          const unreadCount = await repository.markRead(conversation._id, user.role, cursor);
          json(response, 200, { ok: true, unreadCount }); return;
        }
        if (action === 'archive' && request.method === 'POST') {
          if (user.role !== 'owner') throw new PortalError(403, 'Only Ansar can archive conversations.');
          const body = exactObject(await readPortalJson(request), ['archived']);
          if (typeof body.archived !== 'boolean') throw new PortalError(400, 'Choose an archive state.');
          await repository.archive(conversation._id, body.archived); json(response, 200, { ok: true }); return;
        }
        if (action === 'files' && request.method === 'POST') {
          await rate(request, 'uploads:' + user.id, user.role === 'owner' ? 100 : 20, 24 * 60 * 60 * 1000);
          const file = validateUpload(await readPortalJson(request, Math.ceil(MAX_FILE_SIZE / 3) * 4 + 4096));
          json(response, 201, { ok: true, file: await repository.saveFile(conversation._id, user, file, now()) }); return;
        }
      }
      throw new PortalError(404, 'Endpoint not found.');
    } catch (error) {
      if (response.headersSent) { response.destroy?.(); return; }
      const status = error instanceof PortalError ? error.status : 503;
      json(response, status, { ok: false, message: error instanceof PortalError ? error.message : 'The workspace is temporarily unavailable. Please try again shortly.' },
        status === 429 ? { 'Retry-After': '60' } : {});
    }
  };
}
