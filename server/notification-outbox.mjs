import { createHash, randomUUID } from 'node:crypto';
import { canonicalEmail, uuidPattern } from './portal-security.mjs';
import { createPortalMailer } from './portal-mailer.mjs';

export const NOTIFICATION_SPACING_MS = 5 * 60 * 1000;
export const NOTIFICATION_LEASE_MS = 2 * 60 * 1000;
export const NOTIFICATION_MAX_ATTEMPTS = 6;
const HISTORY_MS = 30 * 24 * 60 * 60 * 1000;
const pools = new Map();
const digest = value => createHash('sha256').update(value).digest('hex');
const safeId = value => typeof value === 'string' && uuidPattern.test(value);
const recipientKey = (email, path) => digest(email + '\0' + path);
const flag = environment => environment.NOTIFICATIONS_ENABLED === 'true'
  || (environment.NOTIFICATIONS_ENABLED === undefined && environment.PORTAL_EMAIL_NOTIFICATIONS === 'true');

export function notificationOrigin(environment) {
  try {
    const raw = environment.PORTAL_ORIGIN || environment.CONTACT_ORIGIN;
    const value = new URL(raw);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(value.hostname);
    if (value.username || value.password || value.pathname !== '/' || value.search || value.hash
      || (value.protocol !== 'https:' && !(environment.NODE_ENV !== 'production' && local && value.protocol === 'http:'))) return null;
    return value.origin;
  } catch { return null; }
}

async function connection(environment) {
  const uri = environment.MONGODB_URI?.trim(), database = environment.MONGODB_DB?.trim() || 'portfolio';
  const inquiries = environment.MONGODB_COLLECTION?.trim() || 'contact_inquiries';
  if (!/^mongodb(?:\+srv)?:\/\//.test(uri || '') || !/^[a-zA-Z0-9_-]{1,63}$/.test(database)
    || !/^[a-zA-Z0-9_-]{1,80}$/.test(inquiries)) throw new Error('Notification storage is unavailable.');
  const key = uri + '\0' + database;
  if (!pools.has(key)) {
    const opening = (async () => {
      const { MongoClient } = await import('mongodb');
      const client = new MongoClient(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 7000, connectTimeoutMS: 7000 });
      try {
        await client.connect();
        const db = client.db(database);
        await Promise.all([
          db.collection('notification_jobs').createIndex({ status: 1, availableAt: 1, createdAt: 1 }),
          db.collection('notification_jobs').createIndex({ leaseUntil: 1 }),
          db.collection('notification_jobs').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
          db.collection('notification_recipients').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
          db.collection(inquiries).createIndex({ notificationPending: 1, createdAt: 1 }),
          db.collection('portal_messages').createIndex({ notificationPending: 1, createdAt: 1 }),
          db.collection('portal_project_events').createIndex({ notificationPending: 1, createdAt: 1 }),
        ]);
        return { db, client };
      } catch { await client.close().catch(() => {}); throw new Error('Notification storage is unavailable.'); }
    })();
    pools.set(key, opening);
    opening.catch(() => { if (pools.get(key) === opening) pools.delete(key); });
  }
  return pools.get(key);
}

export async function closeNotificationDatabase() {
  const active = [...pools.values()]; pools.clear();
  await Promise.all(active.map(async opening => { const value = await opening.catch(() => null); await value?.client.close(); }));
}

export function createNotificationRepository(environment = process.env) {
  const connect = () => connection(environment);
  const inquiryCollection = environment.MONGODB_COLLECTION?.trim() || 'contact_inquiries';
  return {
    isConfigured: () => /^mongodb(?:\+srv)?:\/\//.test(environment.MONGODB_URI?.trim() || ''),
    async enqueue(job) {
      const { db } = await connect();
      await db.collection('notification_jobs').updateOne({ _id: job._id }, { $setOnInsert: job }, { upsert: true });
    },
    async acknowledgeSource(kind, id) {
      const { db } = await connect();
      const collection = kind === 'inquiry' ? inquiryCollection : kind === 'project' ? 'portal_project_events' : 'portal_messages';
      await db.collection(collection).updateOne({ _id: id }, { $set: { notificationPending: false } });
    },
    async pendingSources(limit) {
      const { db } = await connect();
      const inquiries = await db.collection(inquiryCollection).find({ notificationPending: true })
        .project({ _id: 1 }).sort({ createdAt: 1 }).limit(limit).toArray();
      const messages = await db.collection('portal_messages').aggregate([
        { $match: { notificationPending: true } }, { $sort: { createdAt: 1 } }, { $limit: limit },
        { $lookup: { from: 'portal_conversations', localField: 'conversationId', foreignField: '_id', as: 'conversation' } },
        { $project: { _id: 1, conversationId: 1, senderRole: 1, clientEmail: { $arrayElemAt: ['$conversation.client.email', 0] } } },
      ]).toArray();
      const projects = await db.collection('portal_project_events').aggregate([
        { $match: { notificationPending: true } }, { $sort: { createdAt: 1 } }, { $limit: limit },
        { $lookup: { from: 'portal_conversations', localField: 'conversationId', foreignField: '_id', as: 'conversation' } },
        { $project: { _id: 1, conversationId: 1, senderRole: '$actor.role', clientEmail: { $arrayElemAt: ['$conversation.client.email', 0] } } },
      ]).toArray();
      return { inquiries, messages, projects };
    },
    async claim(timestamp) {
      const { db } = await connect();
      return db.collection('notification_jobs').findOneAndUpdate({ $or: [
        { status: { $in: ['pending', 'retry'] }, availableAt: { $lte: new Date(timestamp) } },
        { status: 'processing', leaseUntil: { $lte: new Date(timestamp) } },
      ] }, { $set: { status: 'processing', leaseToken: randomUUID(), leaseUntil: new Date(timestamp + NOTIFICATION_LEASE_MS) } },
      { sort: { createdAt: 1, _id: 1 }, returnDocument: 'after' });
    },
    async deliverable(job) {
      const { db } = await connect();
      if (job.kind === 'inquiry') return Boolean(await db.collection(inquiryCollection).findOne({ _id: job.sourceId }, { projection: { _id: 1 } }));
      const message = await db.collection(job.kind === 'project' ? 'portal_project_events' : 'portal_messages').findOne({ _id: job.sourceId, conversationId: job.conversationId }, { projection: { _id: 1 } });
      if (!message) return false;
      const conversation = await db.collection('portal_conversations').findOne({ _id: job.conversationId }, { projection: { clientId: 1, client: 1 } });
      if (!conversation) return false;
      if (job.path === '/portal/') return Boolean(await db.collection('portal_users').findOne(
        { _id: conversation.clientId, email: job.email, role: 'client', disabledAt: { $exists: false } }, { projection: { _id: 1 } }));
      return true;
    },
    async reserveRecipient(job, timestamp) {
      const { db } = await connect(), recipients = db.collection('notification_recipients');
      const previous = await recipients.findOne({ _id: job.recipientKey });
      if (previous?.sentThrough && +previous.sentThrough >= +job.createdAt) return { covered: true };
      try {
        const reserved = await recipients.findOneAndUpdate({ _id: job.recipientKey, $or: [
          { nextAllowedAt: { $lte: new Date(timestamp) } }, { nextAllowedAt: { $exists: false } },
        ] }, { $set: { nextAllowedAt: new Date(timestamp + NOTIFICATION_SPACING_MS), expiresAt: new Date(timestamp + HISTORY_MS) } },
        { upsert: true, returnDocument: 'after' });
        return reserved ? { allowed: true } : { retryAt: timestamp + NOTIFICATION_SPACING_MS };
      } catch (error) {
        if (error.code !== 11000) throw error;
        const current = await recipients.findOne({ _id: job.recipientKey });
        return current?.sentThrough && +current.sentThrough >= +job.createdAt
          ? { covered: true } : { retryAt: +current.nextAllowedAt || timestamp + NOTIFICATION_SPACING_MS };
      }
    },
    async defer(job, availableAt) {
      const { db } = await connect();
      await db.collection('notification_jobs').updateOne({ _id: job._id, status: 'processing', leaseToken: job.leaseToken },
        { $set: { status: 'pending', availableAt: new Date(availableAt) }, $unset: { leaseToken: '', leaseUntil: '' } });
    },
    async attempted(job) {
      const { db } = await connect();
      const result = await db.collection('notification_jobs').updateOne({ _id: job._id, status: 'processing', leaseToken: job.leaseToken }, { $inc: { attempts: 1 } });
      return result.modifiedCount === 1;
    },
    async finish(job, timestamp, status = 'sent', sentThrough = timestamp) {
      const { db } = await connect();
      const result = await db.collection('notification_jobs').updateOne({ _id: job._id, status: 'processing', leaseToken: job.leaseToken },
        { $set: { status, completedAt: new Date(timestamp), expiresAt: new Date(timestamp + HISTORY_MS) }, $unset: { leaseToken: '', leaseUntil: '', lastError: '' } });
      if (result.modifiedCount && status === 'sent') {
        await db.collection('notification_recipients').updateOne({ _id: job.recipientKey }, { $max: { sentThrough: new Date(sentThrough) } });
        await db.collection('notification_jobs').updateMany({ recipientKey: job.recipientKey, createdAt: { $lte: new Date(sentThrough) }, status: { $in: ['pending', 'retry'] } },
          { $set: { status: 'coalesced', completedAt: new Date(timestamp), expiresAt: new Date(timestamp + HISTORY_MS) } });
      }
    },
    async failed(job, timestamp) {
      const { db } = await connect();
      const attempts = (job.attempts || 0) + 1, terminal = attempts >= NOTIFICATION_MAX_ATTEMPTS;
      const delay = Math.max(NOTIFICATION_SPACING_MS, Math.min(30 * 60 * 1000, 60 * 1000 * 2 ** (attempts - 1)));
      await db.collection('notification_jobs').updateOne({ _id: job._id, status: 'processing', leaseToken: job.leaseToken },
        { $set: { status: terminal ? 'failed' : 'retry', availableAt: new Date(timestamp + delay), lastError: 'delivery_failed',
          ...(terminal ? { completedAt: new Date(timestamp), expiresAt: new Date(timestamp + HISTORY_MS) } : {}) }, $unset: { leaseToken: '', leaseUntil: '' } });
    },
    async status() {
      const { db } = await connect();
      const counts = await db.collection('notification_jobs').aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]).toArray();
      return Object.fromEntries(counts.filter(item => ['pending', 'retry', 'processing', 'sent', 'coalesced', 'cancelled', 'failed'].includes(item._id)).map(item => [item._id, item.count]));
    },
  };
}

export function createNotificationService({ environment = process.env, now = Date.now,
  mailer = createPortalMailer(environment), repository = createNotificationRepository(environment) } = {}) {
  let processing = false;
  const enabled = () => flag(environment) && Boolean(notificationOrigin(environment))
    && Boolean(canonicalEmail(environment.PORTAL_OWNER_EMAIL || 'ansarjhedu@gmail.com')) && mailer.isConfigured() && repository.isConfigured();
  async function enqueue(kind, sourceId, email, path, conversationId) {
    if (!enabled()) return { queued: false, enabled: false };
    if (!safeId(sourceId) || (conversationId && !safeId(conversationId)) || !canonicalEmail(email)) throw new TypeError('Invalid notification reference.');
    const job = { _id: kind + ':' + sourceId, kind, sourceId, email: canonicalEmail(email), path,
      ...(conversationId ? { conversationId } : {}), recipientKey: recipientKey(canonicalEmail(email), path),
      status: 'pending', attempts: 0, createdAt: new Date(now()), availableAt: new Date(now()) };
    await repository.enqueue(job);
    await repository.acknowledgeSource(kind, sourceId);
    return { queued: true };
  }
  const enqueueInquiry = ({ inquiryId }) => enqueue('inquiry', inquiryId,
    canonicalEmail(environment.PORTAL_OWNER_EMAIL || 'ansarjhedu@gmail.com'), '/portal/inbox/');
  const enqueueUpdate = (kind, { conversationId, messageId, senderRole, clientEmail }) => {
    if (!enabled()) return Promise.resolve({ queued: false, enabled: false });
    if (!['owner', 'client'].includes(senderRole)) return Promise.reject(new TypeError('Invalid notification role.'));
    return enqueue(kind, messageId, senderRole === 'owner' ? canonicalEmail(clientEmail)
      : canonicalEmail(environment.PORTAL_OWNER_EMAIL || 'ansarjhedu@gmail.com'), senderRole === 'owner' ? '/portal/' : '/portal/inbox/', conversationId);
  };
  const enqueueMessage = payload => enqueueUpdate('message', payload);
  const enqueueProject = payload => enqueueUpdate('project', { ...payload, messageId: payload.eventId });
  return {
    isEnabled: enabled, enqueueInquiry, enqueueMessage, enqueueProject,
    async processBatch({ limit = 20 } = {}) {
      if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new RangeError('Choose a batch limit from 1 to 100.');
      if (!enabled()) return { enabled: false, sent: 0, failed: 0, deferred: 0, coalesced: 0, cancelled: 0 };
      if (processing) return { enabled: true, busy: true };
      processing = true;
      const result = { enabled: true, sent: 0, failed: 0, deferred: 0, coalesced: 0, cancelled: 0 };
      try {
        const pending = await repository.pendingSources(limit);
        for (const item of pending.inquiries) await enqueueInquiry({ inquiryId: item._id });
        for (const item of pending.messages) await enqueueMessage({ conversationId: item.conversationId,
          messageId: item._id, senderRole: item.senderRole, clientEmail: item.clientEmail });
        for (const item of pending.projects || []) await enqueueProject({ conversationId: item.conversationId,
          eventId: item._id, senderRole: item.senderRole, clientEmail: item.clientEmail });
        for (let index = 0; index < limit; index++) {
          const job = await repository.claim(now());
          if (!job) break;
          try {
            if (!await repository.deliverable(job)) { await repository.finish(job, now(), 'cancelled'); result.cancelled++; continue; }
            const permit = await repository.reserveRecipient(job, now());
            if (permit.covered) { await repository.finish(job, now(), 'coalesced'); result.coalesced++; continue; }
            if (!permit.allowed) { await repository.defer(job, Math.max(now() + 1000, permit.retryAt)); result.deferred++; continue; }
            if (!await repository.attempted(job)) continue;
            const sentThrough = now();
            const target = job.kind === 'inquiry' ? job.path + '?view=inquiries' : job.path;
            const payload = { email: job.email, url: new URL(target, notificationOrigin(environment)).href, notificationId: digest(job._id) };
            if (job.kind === 'inquiry') await mailer.sendInquiryNotice(payload);
            else if (job.kind === 'project' && mailer.sendProjectNotice) await mailer.sendProjectNotice(payload);
            else await mailer.sendNotification(payload);
            await repository.finish(job, now(), 'sent', sentThrough); result.sent++;
          } catch {
            await repository.failed(job, now()); result.failed++;
          }
        }
        return result;
      } finally { processing = false; }
    },
    async status() { return { enabled: enabled(), counts: enabled() ? await repository.status() : {} }; },
    async close() { mailer.close?.(); await closeNotificationDatabase(); },
  };
}
