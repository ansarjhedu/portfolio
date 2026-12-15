// Explicit isolated persistence verification. Uses fake mail only, and always
// removes its uniquely named test database. Never mutates the application DB.
import assert from 'node:assert/strict';
import { randomUUID, randomBytes } from 'node:crypto';
import { Readable } from 'node:stream';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { MongoClient } from 'mongodb';
import { createPortalHandler } from '../server/portal-handler.mjs';
import { createPortalRepository, closePortalDatabase } from '../server/portal-store.mjs';
import { createContactHandler } from '../server/contact-handler.mjs';
import { closeContactDatabase } from '../server/contact-store.mjs';
import { hashPassword } from '../server/portal-auth.mjs';
import { createNotificationService, createNotificationRepository, closeNotificationDatabase, NOTIFICATION_LEASE_MS } from '../server/notification-outbox.mjs';

if (!process.argv.includes('--isolated-live-db')) throw new Error('Pass --isolated-live-db to run the isolated launch checks.');
process.loadEnvFile('.env');
const databaseName = 'portfolio_qa_launch_' + randomBytes(8).toString('hex');
const disposable = () => /^portfolio_qa_launch_[a-f0-9]{16}$/.test(databaseName) && databaseName !== process.env.MONGODB_DB;
assert(disposable());
let clock = Date.now(), failMail = false;
const origin = 'http://127.0.0.1:4173';
const environment = { MONGODB_URI: process.env.MONGODB_URI, MONGODB_DB: databaseName, PORTAL_OWNER_EMAIL: 'owner@example.test',
  PORTAL_SESSION_SECRET: randomBytes(48).toString('hex'), PORTAL_ORIGIN: origin, CONTACT_ORIGIN: origin, NOTIFICATIONS_ENABLED: 'true' };
const codes = new Map(), emails = [];
const mailer = { isConfigured: () => true,
  async sendCode({ email, code }) { assert(email.endsWith('@example.test')); codes.set(email, code); },
  async sendNotification(payload) { assert(payload.email.endsWith('@example.test')); if (failMail) throw new Error('Injected mail outage'); emails.push(payload); },
  async sendInquiryNotice(payload) { return this.sendNotification(payload); },
};
const portal = createPortalRepository(environment);
const notifications = createNotificationService({ environment, now: () => clock, mailer });
const handler = createPortalHandler({ environment, repository: portal, notifications, mailer, now: () => clock });
const contact = createContactHandler({ environment, notifications: { async enqueueInquiry() { throw new Error('Injected queue outage'); } } });
const report = { scope: 'Isolated MongoDB launch checks; injected mailer, no real emails or application records.', checks: [], cleanedUp: false };
let client, connected = false, current = 'connect';
const pass = () => report.checks.push({ test: current, passed: true });
async function request(path, { cookie, method = 'GET', body = {}, contactForm = false } = {}) {
  const req = Readable.from([Buffer.from(JSON.stringify(body))]);
  req.url = contactForm ? '/api/contact' : '/api/portal' + path; req.method = method;
  req.headers = { host: '127.0.0.1:4173', origin, 'content-type': 'application/json', ...(cookie ? { cookie } : {}) };
  req.socket = { encrypted: false, remoteAddress: '127.0.0.1' };
  const res = { headersSent: false,
    writeHead(status, headers) { this.status = status; this.headers = headers; this.headersSent = true; return this; },
    end(raw) { this.body = this.headers['Content-Type']?.startsWith('application/json') ? JSON.parse(String(raw)) : raw; } };
  await (contactForm ? contact : handler)(req, res); return res;
}
const cookies = response => response.headers['Set-Cookie'].filter(value => /^portal_(access|refresh)=/.test(value)).map(value => value.split(';')[0]).join('; ');
async function login(email) {
  let result;
  if (email === environment.PORTAL_OWNER_EMAIL) {
    await portal.bootstrapOwnerPassword(email, await hashPassword('Launch12!'), clock);
    result = await request('/auth/login', { method: 'POST', body: { email, password: 'Launch12!' } });
  } else {
    const challenge = await request('/auth/request', { method: 'POST', body: { email, name: 'Launch Test' } });
    assert.equal(challenge.status, 200);
    result = await request('/auth/verify', { method: 'POST', body: { challengeId: challenge.body.challengeId, code: codes.get(email) } });
  }
  assert.equal(result.status, 200); return { ...result.body, cookie: cookies(result) };
}
try {
  client = new MongoClient(environment.MONGODB_URI, { serverSelectionTimeoutMS: 8000 }); await client.connect(); connected = true;
  const db = client.db(databaseName), owner = await login('owner@example.test'), a = await login('a@example.test'), b = await login('b@example.test');
  const aPath = '/conversations/' + a.conversationId;
  current = 'saved inquiries survive queue failure and appear in the owner inbox';
  for (let index = 0; index < 3; index++) {
    const saved = await request('', { method: 'POST', contactForm: true, body: { intent: 'project', name: 'Test Visitor', email: 'visitor@example.test', message: 'Please discuss this isolated launch integration project.' } });
    assert.equal(saved.status, 201);
  }
  const first = await request('/inquiries?status=new&limit=2', { cookie: owner.cookie });
  assert.equal(first.status, 200); assert.equal(first.body.items.length, 2); assert.equal(first.body.counts.new, 3); assert(first.body.nextCursor);
  assert.equal(await db.collection('contact_inquiries').countDocuments({ notificationPending: true }), 3); pass();
  current = 'inquiry pagination and mutations are restricted to the owner';
  const second = await request('/inquiries?status=new&limit=2&cursor=' + encodeURIComponent(first.body.nextCursor), { cookie: owner.cookie });
  assert.equal(second.body.items.length, 1); assert(!first.body.items.some(item => item.id === second.body.items[0].id));
  assert.equal((await request('/inquiries', { cookie: a.cookie })).status, 403);
  const inquiryId = first.body.items[0].id;
  assert.equal((await request('/inquiries/' + inquiryId + '/status', { method: 'POST', cookie: owner.cookie, body: { status: 'read' } })).status, 200);
  assert.equal((await request('/inquiries?status=read', { cookie: owner.cookie })).body.items.length, 1);
  assert.equal((await request('/inquiries/' + inquiryId + '/delete', { method: 'POST', cookie: owner.cookie, body: {} })).status, 400);
  assert.equal((await request('/inquiries/' + inquiryId + '/delete', { method: 'POST', cookie: owner.cookie, body: { confirm: true } })).status, 200);
  assert.equal(await db.collection('contact_inquiries').countDocuments({ _id: inquiryId }), 0); pass();

  const uploadBody = { name: 'launch-test.txt', type: 'text/plain', data: Buffer.from('Isolated file deletion and cleanup evidence.').toString('base64') };
  const upload = async () => {
    const response = await request(aPath + '/files', { method: 'POST', cookie: a.cookie, body: uploadBody }); assert.equal(response.status, 201); return response.body.file;
  };
  const send = async (session, body) => request('/conversations/' + a.conversationId + '/messages', { method: 'POST', cookie: session.cookie,
    body: { body: 'Isolated integration message.', clientMessageId: randomUUID(), ...body } });
  current = 'shared-file deletion enforces uploader ownership and removes chunks and references';
  const file = await upload(), message = await send(a, { attachmentIds: [file.id] }); assert.equal(message.status, 201);
  current = 'conversation search finds literal body and file matches and keeps read state unchanged';
  const readState = await db.collection('portal_conversations').findOne({ _id: a.conversationId });
  for (const session of [a, owner]) {
    for (const q of ['integration', 'launch-test.txt']) {
      const found = await request(aPath + '/search?q=' + encodeURIComponent(q), { cookie: session.cookie });
      assert.equal(found.status, 200); assert.equal(found.body.messages.length, 1); assert.equal(found.body.messages[0].id, message.body.message.id);
    }
    const context = await request(aPath + '/message-context?messageId=' + message.body.message.id, { cookie: session.cookie });
    assert.equal(context.status, 200); assert.equal(context.body.anchorId, message.body.message.id);
    assert.equal(context.body.messages.length, 1); assert.equal(context.body.messages[0].attachments[0].name, 'launch-test.txt');
  }
  assert.equal((await request(aPath + '/search?q=' + encodeURIComponent('.*'), { cookie: a.cookie })).body.messages.length, 0);
  assert.equal((await request(aPath + '/search?q=integration', { cookie: b.cookie })).status, 404);
  assert.equal((await request(aPath + '/message-context?messageId=' + message.body.message.id, { cookie: b.cookie })).status, 404);
  assert.deepEqual(await db.collection('portal_conversations').findOne({ _id: a.conversationId }), readState); pass();
  current = 'shared-file deletion enforces uploader ownership and removes chunks and references';
  assert.equal((await request('/files/' + file.id + '/delete', { method: 'POST', cookie: b.cookie, body: { confirm: true } })).status, 404);
  const erased = await request('/files/' + file.id + '/delete', { method: 'POST', cookie: a.cookie, body: { confirm: true } }); assert.equal(erased.status, 200);
  assert.equal(await db.collection('portal_uploads.files').countDocuments({ _id: file.id }), 0);
  assert.equal(await db.collection('portal_uploads.chunks').countDocuments({ files_id: file.id }), 0);
  assert.equal((await db.collection('portal_messages').findOne({ _id: message.body.message.id })).attachments.length, 0); pass();
  current = 'removed attachment names disappear from search and context';
  assert.equal((await request(aPath + '/search?q=launch-test.txt', { cookie: a.cookie })).body.messages.length, 0);
  const removedContext = await request(aPath + '/message-context?messageId=' + message.body.message.id, { cookie: owner.cookie });
  assert.equal(removedContext.status, 200); assert.equal(removedContext.body.messages[0].attachments.length, 0); pass();

  current = 'abandoned cleanup preserves recently uploaded and shared files';
  const abandoned = await upload(), recent = await upload(), shared = await upload();
  assert.equal((await send(a, { attachmentIds: [shared.id] })).status, 201);
  await db.collection('portal_uploads.files').updateMany({ _id: { $in: [abandoned.id, shared.id] } }, { $set: { uploadDate: new Date(clock - 25 * 60 * 60 * 1000) } });
  const cleanup = await request('/storage/cleanup', { method: 'POST', cookie: owner.cookie, body: { confirm: true } });
  assert.equal(cleanup.status, 200); assert.equal(cleanup.body.deletedFiles, 1);
  assert(await db.collection('portal_uploads.files').findOne({ _id: recent.id })); assert(await db.collection('portal_uploads.files').findOne({ _id: shared.id }));
  assert.equal((await request('/storage/cleanup', { method: 'POST', cookie: a.cookie, body: { confirm: true } })).status, 403); pass();

  current = 'concurrent attach and delete cannot leave a dangling attachment or negative quota';
  const racing = await upload();
  const raced = await Promise.all([send(a, { attachmentIds: [racing.id] }), request('/files/' + racing.id + '/delete', { method: 'POST', cookie: owner.cookie, body: { confirm: true } })]);
  assert([201, 400].includes(raced[0].status)); assert.equal(raced[1].status, 200);
  assert.equal(await db.collection('portal_messages').countDocuments({ 'attachments.id': racing.id }), 0);
  const total = await db.collection('portal_uploads.files').aggregate([{ $match: { 'metadata.conversationId': a.conversationId } }, { $group: { _id: null, bytes: { $sum: '$length' } } }]).next();
  assert.equal((await db.collection('portal_conversations').findOne({ _id: a.conversationId })).storageBytes, total?.bytes || 0); pass();

  current = 'owner storage summary reports accurate usage and notification state';
  const storage = await request('/storage', { cookie: owner.cookie }); assert.equal(storage.status, 200);
  assert.equal(storage.body.storage.totalFiles, 2); assert.equal(storage.body.storage.sharedFiles, 1); assert.equal(storage.body.notifications.enabled, true); pass();

  // From this point all mail goes only to the injected in-memory provider.
  await db.collection('notification_jobs').deleteMany({}); await db.collection('notification_recipients').deleteMany({});
  await db.collection('portal_messages').updateMany({}, { $set: { notificationPending: false } });
  await db.collection('contact_inquiries').updateMany({}, { $set: { notificationPending: false } });
  const survivor = await db.collection('contact_inquiries').findOne({});
  await notifications.enqueueInquiry({ inquiryId: survivor._id }); await notifications.enqueueInquiry({ inquiryId: survivor._id });
  const reply = await send(owner, {}); assert.equal(reply.status, 201);
  current = 'notification deduplication and atomic leases separate concurrent workers';
  assert.equal(await db.collection('notification_jobs').countDocuments({ kind: 'inquiry' }), 1);
  const queue = createNotificationRepository(environment);
  const claims = await Promise.all([queue.claim(clock), queue.claim(clock)]); assert(claims.every(Boolean)); assert.notEqual(claims[0]._id, claims[1]._id);
  assert.equal(await queue.claim(clock), null); pass();
  current = 'expired worker leases recover and deliver private link-only alerts';
  clock += NOTIFICATION_LEASE_MS + 1;
  const recovered = await notifications.processBatch(); assert.equal(recovered.sent, 2); assert.equal(emails.length, 2);
  assert(emails.every(email => Object.keys(email).sort().join(',') === 'email,notificationId,url'));
  assert.equal(await db.collection('notification_jobs').countDocuments({ status: 'sent' }), 2); pass();
  current = 'SMTP outages retry durably after backoff and pending source reconciliation';
  clock += 5 * 60 * 1000 + 1; failMail = true;
  const again = await send(a, {}); assert.equal(again.status, 201);
  const failed = await notifications.processBatch(); assert.equal(failed.failed, 1);
  assert.equal(await db.collection('notification_jobs').countDocuments({ status: 'retry' }), 1);
  clock += 5 * 60 * 1000 + 1; failMail = false;
  assert.equal((await notifications.processBatch()).sent, 1);
  assert.equal(await db.collection('notification_jobs').countDocuments({ status: 'retry' }), 0); pass();
  current = 'project details remain lazy and isolated to the owner and matching client';
  const empty = await request(aPath + '/project', { cookie: a.cookie });
  assert.equal(empty.status, 200); assert.equal(empty.body.project.version, 0);
  assert.equal(await db.collection('portal_projects').countDocuments({}), 0);
  assert.equal((await request(aPath + '/project', { cookie: b.cookie })).status, 404);
  assert.equal((await request(aPath + '/project', { method: 'POST', cookie: b.cookie, body: { operation: 'saveBrief', expectedVersion: 0, brief: { goal: 'Intrusion' } } })).status, 404);
  pass();
  let project = empty.body.project;
  async function update(session, operation, fields = {}, path = aPath) {
    const latest = await request(path + '/project', { cookie: session.cookie }); assert.equal(latest.status, 200);
    const result = await request(path + '/project', { method: 'POST', cookie: session.cookie, body: { operation, expectedVersion: latest.body.project.version, ...fields } });
    if (result.status === 200 && path === aPath) project = result.body.project;
    return result;
  }
  current = 'project brief persistence rejects operators and preserves optional values';
  const initialBrief = { goal: 'Improve store publishing', requirements: 'Reusable collection template\nMetafield ordering',
    targetDate: '2027-03-15', budget: 'USD 2,000–3,000', referenceSlug: 'lily-charmed' };
  assert.equal((await update(a, 'saveBrief', { brief: initialBrief })).status, 200);
  assert.deepEqual(project.brief, initialBrief);
  assert.equal((await update(a, 'saveBrief', { brief: { goal: { $ne: null } } })).status, 400);
  assert.equal((await update(a, 'saveBrief', { brief: { targetDate: '2027-02-30' } })).status, 400); pass();
  current = 'the owner reads the complete saved client brief and cannot replace it';
  const ownerBrief = await request(aPath + '/project', { cookie: owner.cookie });
  assert.equal(ownerBrief.status, 200);
  assert.deepEqual(ownerBrief.body.project.brief, initialBrief);
  assert.equal(ownerBrief.body.project.version, project.version);
  assert.equal(ownerBrief.body.project.updatedAt, project.updatedAt);
  const savedBriefEvent = ownerBrief.body.project.history.at(-1);
  assert.equal(savedBriefEvent.type, 'saveBrief');
  assert.equal(savedBriefEvent.actor.id, a.user.id); assert.equal(savedBriefEvent.actor.role, 'client');
  assert.deepEqual(savedBriefEvent.snapshot, initialBrief);
  assert.equal(savedBriefEvent.createdAt, project.updatedAt);
  assert.equal((await request(aPath + '/project', { cookie: b.cookie })).status, 404);
  assert.equal((await update(owner, 'saveBrief', { brief: { goal: 'Owner replacement' } })).status, 403);
  const unchangedBrief = await request(aPath + '/project', { cookie: owner.cookie });
  assert.deepEqual(unchangedBrief.body.project, ownerBrief.body.project); pass();
  current = 'fresh owner reads show client brief changes and preserve the earlier submitted record';
  const revisedBrief = { ...initialBrief, requirements: 'Updated collection controls\nResponsive product templates', budget: '' };
  assert.equal((await update(a, 'saveBrief', { brief: revisedBrief })).status, 200);
  const refreshedBrief = await request(aPath + '/project', { cookie: owner.cookie });
  assert.equal(refreshedBrief.status, 200); assert.deepEqual(refreshedBrief.body.project.brief, revisedBrief);
  assert.equal(refreshedBrief.body.project.version, ownerBrief.body.project.version + 1);
  assert.deepEqual(refreshedBrief.body.project.history[0], savedBriefEvent);
  assert.deepEqual(refreshedBrief.body.project.history.at(-1).snapshot, revisedBrief);
  assert.equal(refreshedBrief.body.project.history.at(-1).actor.id, a.user.id);
  assert.equal((await request(aPath + '/project', { cookie: b.cookie })).status, 404); pass();
  const summary = { title: 'Reusable store publishing', scope: 'Theme template and metafield workflow.', deliverables: 'Template and editing controls', nextAction: 'Review the draft.' };
  current = 'concurrent scope publication produces one revision and one immutable event';
  const version = project.version;
  const races = await Promise.all([1, 2].map(index => request(aPath + '/project', { method: 'POST', cookie: owner.cookie, body: { operation: 'publishSummary', expectedVersion: version, summary: { ...summary, title: summary.title + index } } })));
  assert.deepEqual(races.map(result => result.status).sort(), [200, 409]);
  project = races.find(result => result.status === 200).body.project;
  assert.equal(project.summary.revision, 1);
  assert.equal(await db.collection('portal_project_events').countDocuments({ conversationId: a.conversationId, type: 'publishSummary' }), 1); pass();
  current = 'scope approval is client-only and bound to the current published revision';
  assert.equal((await update(a, 'publishSummary', { summary })).status, 403);
  assert.equal((await update(owner, 'approveSummary', { summaryRevision: 1 })).status, 403);
  assert.equal((await update(a, 'approveSummary', { summaryRevision: 1 })).status, 200);
  assert.equal((await update(a, 'saveBrief', { brief: { goal: 'Alter approved requirement' } })).status, 409);
  assert.equal((await update(owner, 'publishSummary', { summary })).status, 200); assert.equal(project.summaryApproval, null);
  assert.equal((await update(a, 'approveSummary', { summaryRevision: 1 })).status, 409);
  assert.equal((await update(a, 'approveSummary', { summaryRevision: 2 })).status, 200);
  assert.equal(project.history.find(event => event.type === 'publishSummary').snapshot.revision, 1); pass();
  current = 'milestone reviews and reopening preserve the approved revision history';
  assert.equal((await update(a, 'addMilestone', { title: 'Unauthorized milestone' })).status, 403);
  assert.equal((await update(owner, 'addMilestone', { title: 'Theme template', description: 'Editor-controlled publishing', dueDate: '' })).status, 200);
  const milestoneId = project.milestones[0].id;
  assert.equal((await update(owner, 'updateMilestone', { milestoneId, status: 'ready_for_review', reviewNote: 'Ready for a review.' })).status, 200);
  assert.equal((await update(owner, 'reviewMilestone', { milestoneId, revision: 2, decision: 'approved' })).status, 403);
  assert.equal((await update(a, 'reviewMilestone', { milestoneId, revision: 2, decision: 'changes_requested', note: 'Adjust mobile spacing.' })).status, 200);
  assert.equal((await update(owner, 'updateMilestone', { milestoneId, status: 'ready_for_review' })).status, 200);
  assert.equal((await update(a, 'reviewMilestone', { milestoneId, revision: 2, decision: 'approved' })).status, 409);
  assert.equal((await update(a, 'reviewMilestone', { milestoneId, revision: 3, decision: 'approved' })).status, 200);
  assert.equal((await update(owner, 'updateMilestone', { milestoneId, status: 'in_progress' })).status, 200);
  assert.equal(project.milestones[0].review, null); assert.equal(project.milestones[0].revision, 4); pass();
  current = 'meeting requests remain pending until owner confirmation and conflicting confirmations are blocked';
  const meeting = { startAt: new Date(clock + 24 * 60 * 60 * 1000).toISOString(), timeZone: 'Asia/Karachi', durationMinutes: 30, note: 'A short discovery call.' };
  assert.equal((await update(a, 'requestMeeting', meeting)).status, 200); const meetingA = project.meeting.id;
  assert.equal((await update(a, 'confirmMeeting', { meetingId: meetingA })).status, 403);
  const bPath = '/conversations/' + b.conversationId;
  const bMeeting = await update(b, 'requestMeeting', { ...meeting, timeZone: 'America/New_York' }, bPath); assert.equal(bMeeting.status, 200);
  const confirmations = await Promise.all([
    update(owner, 'confirmMeeting', { meetingId: meetingA }),
    update(owner, 'confirmMeeting', { meetingId: bMeeting.body.project.meeting.id }, bPath),
  ]);
  assert.deepEqual(confirmations.map(result => result.status).sort(), [200, 409]);
  assert.equal(await db.collection('portal_projects').countDocuments({ 'meeting.status': 'confirmed' }), 1);
  assert.equal((await update(a, 'cancelMeeting', { meetingId: meetingA })).status, 200); pass();
  current = 'project event records survive request exit and reconcile to link-only notifications';
  await db.collection('notification_jobs').deleteMany({}); await db.collection('notification_recipients').deleteMany({});
  await db.collection('portal_messages').updateMany({}, { $set: { notificationPending: false } });
  await db.collection('contact_inquiries').updateMany({}, { $set: { notificationPending: false } });
  await db.collection('portal_project_events').updateMany({}, { $set: { notificationPending: false } });
  const before = await portal.getProjectWorkspace(a.conversationId, a.user);
  await portal.updateProjectWorkspace(a.conversationId, a.user, { operation: 'cancelMeeting', expectedVersion: before.version, meetingId: before.meeting.id }, clock).catch(() => {});
  // A direct store update deliberately skips request enqueueing.
  const freshProject = await portal.getProjectWorkspace(b.conversationId, b.user);
  await portal.updateProjectWorkspace(b.conversationId, b.user, { operation: 'saveBrief', expectedVersion: freshProject.version, brief: { goal: 'Persisted brief update' } }, clock);
  assert.equal(await db.collection('portal_project_events').countDocuments({ notificationPending: true }), 1);
  const countBefore = emails.length;
  assert.equal((await notifications.processBatch()).sent, 1); assert.equal(emails.length, countBefore + 1);
  assert.equal(await db.collection('portal_project_events').countDocuments({ notificationPending: true }), 0);
  const persistedEvents = await db.collection('portal_project_events').countDocuments({ conversationId: a.conversationId });
  const viewed = await portal.getProjectWorkspace(a.conversationId, a.user);
  assert.equal(viewed.version, persistedEvents); assert(viewed.history.every(event => !Object.hasOwn(event, 'notificationPending'))); pass();
  report.passed = true;
} catch (error) {
  report.passed = false; report.failedCheck = current; report.errorType = error.name; report.code = error.code || null;
  if (error.name === 'AssertionError') report.assertion = { actual: error.actual, expected: error.expected };
  process.exitCode = 1;
} finally {
  await Promise.allSettled([closePortalDatabase(), closeContactDatabase(), closeNotificationDatabase()]);
  if (connected && disposable()) {
    try { await client.db(databaseName).dropDatabase(); report.cleanedUp = true; }
    catch { report.cleanupFailed = true; report.passed = false; process.exitCode = 1; }
  }
  await client?.close().catch(() => {});
  const output = resolve('../portfolio-audits/portal'); await mkdir(output, { recursive: true });
  await writeFile(resolve(output, 'launch-integration.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
}
