import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createNotificationService, notificationOrigin } from '../server/notification-outbox.mjs';

const environment = { NOTIFICATIONS_ENABLED: 'true', PORTAL_ORIGIN: 'https://portfolio.example', PORTAL_OWNER_EMAIL: 'owner@example.test' };
function setup({ failure = false, allowed = true, covered = false, lease = true, deliverable = true, pending = false } = {}) {
  const sourceId = randomUUID(), conversationId = randomUUID(), events = [], jobs = [], mail = [];
  const repository = {
    isConfigured: () => true,
    async enqueue(job) { events.push('queued'); if (!jobs.some(item => item._id === job._id)) jobs.push(job); },
    async acknowledgeSource() { events.push('acknowledged'); },
    async pendingSources() { return { inquiries: pending ? [{ _id: sourceId }] : [], messages: [] }; },
    async claim() { const next = jobs.find(job => !job.claimed); if (next) next.claimed = true; return next; },
    async deliverable() { return deliverable; },
    async reserveRecipient() { return { allowed, covered, retryAt: 10000 }; },
    async attempted() { return lease; },
    async finish(_job, _time, status) { events.push(status); },
    async failed() { events.push('retry'); },
    async defer() { events.push('deferred'); },
    async status() { return { pending: jobs.length }; },
  };
  const send = async payload => { events.push('smtp'); if (failure) throw new Error('private SMTP credentials'); mail.push(payload); };
  const mailer = { isConfigured: () => true, sendInquiryNotice: send, sendNotification: send };
  return { sourceId, conversationId, events, jobs, mail, repository, mailer,
    service: createNotificationService({ environment, now: () => 100, repository, mailer }) };
}

test('notifications require explicit enablement and a safe origin before accessing storage or SMTP', async () => {
  const h = setup();
  const disabled = createNotificationService({ environment: {}, repository: h.repository, mailer: h.mailer });
  assert.equal((await disabled.enqueueInquiry({ inquiryId: h.sourceId })).enabled, false);
  assert.equal((await disabled.processBatch()).enabled, false); assert.deepEqual(h.events, []);
  assert.equal(notificationOrigin({ ...environment, PORTAL_ORIGIN: 'https://user:password@portfolio.example' }), null);
  assert.equal(notificationOrigin({ ...environment, NODE_ENV: 'production', PORTAL_ORIGIN: 'http://localhost:4173' }), null);
  assert.equal(notificationOrigin({ PORTAL_ORIGIN: 'http://localhost:4173' }), 'http://localhost:4173');
});

test('durable enqueue acknowledges the source only after persistence, and emails expose only a link', async () => {
  const h = setup();
  await h.service.enqueueMessage({ conversationId: h.conversationId, messageId: h.sourceId, senderRole: 'owner', clientEmail: 'client@example.test' });
  assert.deepEqual(h.events, ['queued', 'acknowledged']); assert.equal(h.mail.length, 0);
  const result = await h.service.processBatch(); assert.equal(result.sent, 1);
  assert.equal(h.mail[0].email, 'client@example.test'); assert.equal(h.mail[0].url, 'https://portfolio.example/portal/');
  assert.deepEqual(Object.keys(h.mail[0]).sort(), ['email', 'notificationId', 'url']);
  assert.deepEqual(h.events, ['queued', 'acknowledged', 'smtp', 'sent']);
});

test('persisted pending sources recover after a request exits without enqueueing', async () => {
  const h = setup({ pending: true });
  const result = await h.service.processBatch(); assert.equal(result.sent, 1);
  assert.equal(h.jobs[0].sourceId, h.sourceId); assert.equal(h.mail[0].email, 'owner@example.test');
});

test('SMTP failures remain retryable and do not leak provider errors into operational results', async () => {
  const h = setup({ failure: true }); await h.service.enqueueInquiry({ inquiryId: h.sourceId });
  const result = await h.service.processBatch(); assert.equal(result.failed, 1);
  assert(h.events.includes('retry')); assert(!JSON.stringify(result).includes('private')); assert.equal(h.mail.length, 0);
});

test('throttled, covered, deleted-source, and lost-lease jobs never send SMTP', async () => {
  for (const [options, expected] of [[{ allowed: false }, 'deferred'], [{ covered: true }, 'coalesced'], [{ deliverable: false }, 'cancelled'], [{ lease: false }, null]]) {
    const h = setup(options); await h.service.enqueueInquiry({ inquiryId: h.sourceId }); await h.service.processBatch();
    assert.equal(h.mail.length, 0); if (expected) assert(h.events.includes(expected));
  }
});

test('operator-shaped notification IDs, recipients and sender roles are rejected', async () => {
  const h = setup();
  await assert.rejects(h.service.enqueueInquiry({ inquiryId: { $ne: null } }));
  await assert.rejects(h.service.enqueueMessage({ conversationId: h.conversationId, messageId: h.sourceId, senderRole: 'admin', clientEmail: 'client@example.test' }));
  await assert.rejects(h.service.processBatch({ limit: 1000 }));
  assert.equal(h.jobs.length, 0);
});
