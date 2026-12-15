import { createAuthStore } from './portal-auth-store.mjs';
import { createManagementStore } from './portal-management-store.mjs';
import { createProjectWorkspaceStore } from './project-workspace.mjs';
import { createMessageSearchStore } from './portal-search.mjs';
import { randomUUID } from 'node:crypto';
import { PortalError, extractLinks, MAX_FILE_SIZE, canonicalEmail } from './portal-security.mjs';
import { encodeCursor, compareCursors, cursorFilter } from './portal-cursor.mjs';

export const MAX_CONVERSATION_STORAGE = 100 * 1024 * 1024;

const pools = new Map();
const initialized = new Map();
async function connection(environment) {
  const uri = environment.MONGODB_URI?.trim();
  const database = environment.MONGODB_DB?.trim() || 'portfolio';
  if (!/^mongodb(?:\+srv)?:\/\//.test(uri || '') || !/^[a-zA-Z0-9_-]{1,63}$/.test(database)) throw new PortalError(503, 'The client workspace is temporarily unavailable.');
  if (!pools.has(uri)) {
    const opening = (async () => {
      const { MongoClient } = await import('mongodb');
      const client = new MongoClient(uri, { maxPoolSize: 8, serverSelectionTimeoutMS: 7000, connectTimeoutMS: 7000, waitQueueTimeoutMS: 7000 });
      try { await client.connect(); return client; }
      catch { await client.close().catch(() => {}); throw new PortalError(503, 'The client workspace is temporarily unavailable.'); }
    })();
    pools.set(uri, opening);
    opening.catch(() => { if (pools.get(uri) === opening) pools.delete(uri); });
  }
  const client = await pools.get(uri);
  const db = client.db(database);
  const key = uri + '\0' + database;
  if (!initialized.has(key)) {
    const indexes = Promise.all([
      db.collection('portal_users').createIndex({ email: 1 }, { unique: true }),
      db.collection('portal_challenges').createIndex({ challengeId: 1 }, { unique: true }),
      db.collection('portal_challenges').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection('portal_sessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection('portal_auth_families').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection('portal_auth_families').createIndex({ userId: 1, revokedAt: 1 }),
      db.collection('portal_access_tokens').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection('portal_refresh_tokens').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection('portal_refresh_tokens').createIndex({ familyId: 1 }),
      db.collection('portal_rates').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection('portal_conversations').createIndex({ clientId: 1 }, { unique: true }),
      db.collection('portal_conversations').createIndex({ updatedAt: -1 }),
      db.collection('portal_messages').createIndex({ conversationId: 1, createdAt: -1, _id: -1 }),
      db.collection('portal_messages').createIndex({ conversationId: 1, senderRole: 1, createdAt: 1, _id: 1 }),
      db.collection('portal_messages').createIndex({ conversationId: 1, senderId: 1, clientMessageId: 1 }, { unique: true }),
      db.collection('portal_uploads.files').createIndex({ 'metadata.conversationId': 1, 'metadata.createdAt': -1 }),
      db.collection('portal_uploads.files').createIndex({ 'metadata.messageId': 1, uploadDate: 1 }),
      db.collection('portal_project_events').createIndex({ conversationId: 1, version: -1 }, { unique: true }),
    ]);
    initialized.set(key, indexes);
    indexes.catch(() => initialized.delete(key));
  }
  await initialized.get(key);
  return { client, db };
}
const safeUser = user => user && { id: user._id, email: user.email, name: user.name, role: user.role, authVersion: user.authVersion || 0, passwordHash: user.passwordHash, emailVerifiedAt: user.emailVerifiedAt, disabled: Boolean(user.disabledAt) };
function fileDescriptor(file) {
  return { id: file._id, conversationId: file.metadata.conversationId, name: file.metadata.name,
    size: file.length, mimeType: file.metadata.mimeType, createdAt: file.metadata.createdAt,
    senderRole: file.metadata.senderRole, uploaderId: file.metadata.uploaderId };
}
function messageDescriptor(message) {
  return { id: message._id, conversationId: message.conversationId, body: message.body, senderRole: message.senderRole,
    createdAt: message.createdAt, attachments: message.attachments || [], clientMessageId: message.clientMessageId,
    removedAttachmentCount: message.removedAttachmentCount || 0 };
}
export async function closePortalDatabase() {
  const active = [...pools.values()]; pools.clear(); initialized.clear();
  await Promise.all(active.map(async opening => { const client = await opening.catch(() => undefined); await client?.close(); }));
}
export function createPortalRepository(environment = process.env) {
  const connect = () => connection(environment);
  const ownerEmail = () => canonicalEmail(environment.PORTAL_OWNER_EMAIL || 'ansarjhedu@gmail.com');
  const validUser = user => Boolean(user && !user.disabled && user.emailVerifiedAt && ((user.role === 'owner' && user.email === ownerEmail()) || (user.role === 'client' && user.email !== ownerEmail())));
  return {
    isConfigured() { return /^mongodb(?:\+srv)?:\/\//.test(environment.MONGODB_URI?.trim() || ''); },
    async consumeRate(key, limit, windowMs, now) {
      const { db } = await connect();
      const bucket = Math.floor(now / windowMs);
      const record = await db.collection('portal_rates').findOneAndUpdate({ _id: key + ':' + bucket },
        { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((bucket + 1) * windowMs) } }, { upsert: true, returnDocument: 'after' });
      return record.count <= limit;
    },
    async reserveChallenge(record, now) {
      const { db } = await connect();
      const { _id, ...fields } = record;
      try {
        const result = await db.collection('portal_challenges').findOneAndUpdate(
          { _id, $or: [{ nextSendAt: { $lte: new Date(now) } }, { nextSendAt: { $exists: false } }] },
          { $set: fields }, { upsert: true, returnDocument: 'after' });
        return result?.challengeId === record.challengeId;
      } catch (error) { if (error.code === 11000) return false; throw error; }
    },
    async cancelChallenge(challengeId) {
      const { db } = await connect();
      await db.collection('portal_challenges').updateOne({ challengeId }, { $set: { used: true }, $unset: { codeHash: '' } });
    },
    async consumeChallenge(challengeId, suppliedHash, now) {
      const { db } = await connect();
      // Both wrong-attempt accounting and successful consumption happen in one
      // atomic update. Expiration is checked even before TTL cleanup runs.
      return db.collection('portal_challenges').findOneAndUpdate(
        { challengeId, used: false, attempts: { $lt: 5 }, expiresAt: { $gt: new Date(now) } },
        [{ $set: { attempts: { $add: ['$attempts', 1] }, used: { $eq: ['$codeHash', suppliedHash] },
          codeHash: { $cond: [{ $eq: ['$codeHash', suppliedHash] }, '$$REMOVE', '$codeHash'] } } }],
        { returnDocument: 'before' });
    },
    ...createAuthStore({ connect, ownerEmail, validUser, safeUser }),
    ...createManagementStore({ connect, environment }),
    ...createProjectWorkspaceStore({ connect, ownerEmail, validUser, safeUser }),
    ...createMessageSearchStore({ connect, describeMessage: messageDescriptor }),
    async ensureConversation(user, now) {
      const { db } = await connect();
      try {
        return await db.collection('portal_conversations').findOneAndUpdate({ clientId: user.id },
          { $setOnInsert: { _id: randomUUID(), clientId: user.id, client: { name: user.name, email: user.email },
            createdAt: new Date(now), updatedAt: new Date(now), lastMessage: '', ownerUnread: 0, clientUnread: 0, archived: false, storageBytes: 0 } },
          { upsert: true, returnDocument: 'after' });
      } catch (error) { if (error.code === 11000) return db.collection('portal_conversations').findOne({ clientId: user.id }); throw error; }
    },
    async findConversation(id) { const { db } = await connect(); return db.collection('portal_conversations').findOne({ _id: id }); },
    async listConversations(user) {
      const { db } = await connect();
      const items = await db.collection('portal_conversations').find(user.role === 'owner' ? {} : { clientId: user.id })
        .sort({ updatedAt: -1, _id: -1 }).limit(200).toArray();
      return items.map(item => ({ id: item._id, client: item.client, lastMessage: item.lastMessage, updatedAt: item.updatedAt,
        unreadCount: user.role === 'owner' ? item.ownerUnread : item.clientUnread, archived: item.archived }));
    },
    async listMessages(conversationId, { after, before, limit }) {
      const { db } = await connect();
      const filter = { conversationId };
      if (after) Object.assign(filter, cursorFilter(after, 'after'));
      if (before) Object.assign(filter, cursorFilter(before, 'before'));
      const direction = after ? 1 : -1;
      const results = await db.collection('portal_messages').find(filter).sort({ createdAt: direction, _id: direction }).limit(limit + 1).toArray();
      const hasMore = results.length > limit;
      const page = results.slice(0, limit);
      if (!after) page.reverse();
      return { messages: page.map(messageDescriptor), hasMore, cursor: encodeCursor(page[0]), nextCursor: encodeCursor(page.at(-1)) };
    },
    async postMessage(conversation, user, body, attachmentIds, clientMessageId, now) {
      const { db, client } = await connect();
      const existingQuery = { conversationId: conversation._id, senderId: user.id, clientMessageId };
      const session = client.startSession();
      let output;
      try {
        await session.withTransaction(async () => {
          const existing = await db.collection('portal_messages').findOne(existingQuery, { session });
          if (existing) { output = messageDescriptor(existing); return; }
          const current = await db.collection('portal_conversations').findOne({ _id: conversation._id }, { session });
          if (!current) throw new PortalError(404, 'This conversation could not be found.');
          // Transactions serialize writes to this conversation. Advancing its
          // timestamp by at least 1ms also prevents a later commit from landing
          // behind a receive cursor when concurrent sends share a clock tick.
          const createdAt = new Date(Math.max(now, +(current.lastMessageAt || current.updatedAt) + 1));
          const files = attachmentIds.length ? await db.collection('portal_uploads.files').find(
            { _id: { $in: attachmentIds }, 'metadata.conversationId': conversation._id, 'metadata.uploaderId': user.id, 'metadata.messageId': null },
            { session }).toArray() : [];
          if (files.length !== attachmentIds.length) throw new PortalError(400, 'Some attachments are unavailable or already attached. Upload them again.');
          const record = { _id: randomUUID(), ...existingQuery, body, senderRole: user.role, createdAt, notificationPending: true,
            attachments: files.map(fileDescriptor), links: extractLinks(body) };
          await db.collection('portal_messages').insertOne(record, { session });
          if (attachmentIds.length) await db.collection('portal_uploads.files').updateMany(
            { _id: { $in: attachmentIds }, 'metadata.uploaderId': user.id, 'metadata.messageId': null },
            { $set: { 'metadata.messageId': record._id } }, { session });
          await db.collection('portal_conversations').updateOne({ _id: conversation._id },
            { $set: { updatedAt: createdAt, lastMessageAt: createdAt, lastMessage: body.slice(0, 140) || 'Shared ' + files.length + ' file(s)', archived: false },
              $inc: { [user.role === 'owner' ? 'clientUnread' : 'ownerUnread']: 1 } }, { session });
          output = messageDescriptor(record);
        }, { writeConcern: { w: 'majority' } });
      } catch (error) {
        if (error.code === 11000) {
          const existing = await db.collection('portal_messages').findOne(existingQuery);
          if (existing) return messageDescriptor(existing);
        }
        throw error;
      } finally { await session.endSession(); }
      return output;
    },
    async markRead(id, role, cursor) {
      const { db, client } = await connect();
      const session = client.startSession();
      const readKey = role === 'owner' ? 'ownerReadThrough' : 'clientReadThrough';
      const countKey = role === 'owner' ? 'ownerUnread' : 'clientUnread';
      let unreadCount;
      try {
        await session.withTransaction(async () => {
          const seen = await db.collection('portal_messages').findOne({ _id: cursor.id, conversationId: id, createdAt: cursor.createdAt }, { session });
          if (!seen) throw new PortalError(400, 'The read message is not part of this conversation.');
          const conversation = await db.collection('portal_conversations').findOne({ _id: id }, { session });
          const previous = conversation?.[readKey];
          const through = previous && compareCursors(previous, cursor) > 0 ? previous : cursor;
          unreadCount = await db.collection('portal_messages').countDocuments({ conversationId: id,
            senderRole: role === 'owner' ? 'client' : 'owner', ...cursorFilter(through, 'after') }, { session });
          // A concurrent send writes this same document, so MongoDB retries the
          // transaction rather than clearing a message outside its snapshot.
          await db.collection('portal_conversations').updateOne({ _id: id }, { $set: { [readKey]: through, [countKey]: unreadCount } }, { session });
        }, { writeConcern: { w: 'majority' } });
        return unreadCount;
      } finally { await session.endSession(); }
    },
    async archive(id, archived) { const { db } = await connect(); await db.collection('portal_conversations').updateOne({ _id: id }, { $set: { archived } }); },
    async saveFile(conversationId, user, file, now) {
      const { db } = await connect();
      const { GridFSBucket } = await import('mongodb');
      const bucket = new GridFSBucket(db, { bucketName: 'portal_uploads' });
      const size = Buffer.isBuffer(file.buffer) ? file.buffer.length : 0;
      if (!size || size > MAX_FILE_SIZE || size !== file.size) throw new PortalError(400, 'Upload a valid file of up to 5 MB.');
      const scope = { _id: conversationId, ...(user.role === 'owner' ? {} : { clientId: user.id }) };
      const collection = db.collection('portal_conversations');
      const current = await collection.findOne(scope, { projection: { storageBytes: 1 } });
      if (!current) throw new PortalError(404, 'This conversation could not be found.');
      if (current.storageBytes === undefined) {
        // Backfill legacy conversations once. The conditional write cannot
        // overwrite bytes reserved by a concurrent initializer/upload.
        const aggregate = await db.collection('portal_uploads.files').aggregate([
          { $match: { 'metadata.conversationId': conversationId } },
          { $group: { _id: null, bytes: { $sum: '$length' } } },
        ]).next();
        const existingBytes = Number(aggregate?.bytes || 0);
        if (!Number.isSafeInteger(existingBytes) || existingBytes < 0) throw new PortalError(503, 'The file workspace is temporarily unavailable.');
        await collection.updateOne({ ...scope, storageBytes: { $exists: false } }, { $set: { storageBytes: existingBytes } });
      } else if (!Number.isSafeInteger(current.storageBytes) || current.storageBytes < 0) {
        throw new PortalError(503, 'The file workspace is temporarily unavailable.');
      }
      // Reserve before any GridFS write so parallel uploads cannot each see
      // the same free quota. Completed and unattached files both consume it.
      const reserved = await collection.findOneAndUpdate(
        { ...scope, storageBytes: { $gte: 0, $lte: MAX_CONVERSATION_STORAGE - size } },
        { $inc: { storageBytes: size } }, { returnDocument: 'after' });
      if (!reserved) throw new PortalError(413, 'This conversation has reached its 100 MB file limit. Contact Ansar before uploading more files.');
      const id = randomUUID();
      const metadata = { conversationId, uploaderId: user.id, senderRole: user.role, name: file.name,
        mimeType: file.mimeType, createdAt: new Date(now), messageId: null };
      let stream;
      try {
        stream = bucket.openUploadStreamWithId(id, id, { metadata });
        await new Promise((resolve, reject) => { stream.once('finish', resolve); stream.once('error', reject); stream.end(file.buffer); });
        return { id, conversationId, name: file.name, mimeType: file.mimeType, size, createdAt: metadata.createdAt, senderRole: user.role, uploaderId: user.id, canDelete: true };
      } catch (error) {
        // Only this failed upload's generated ID is cleaned up. Do not remove
        // completed files or perform automatic conversation-wide deletions.
        let cleaned = !stream;
        if (stream) {
          try { await stream.abort(); cleaned = true; }
          catch {
            // GridFS abort may reject once _final has run. Bucket.delete also
            // removes orphan chunks when no completed file document exists.
            try { await bucket.delete(id); cleaned = true; }
            catch (cleanupError) {
              cleaned = cleanupError.name === 'MongoRuntimeError'
                && cleanupError.message === 'File not found for id ' + id;
            }
          }
          stream.destroy();
        }
        // If cleanup cannot be confirmed (for example, DB outage), retain the
        // reservation conservatively rather than undercount stored chunks.
        if (cleaned) await collection.updateOne(
          { ...scope, storageBytes: { $gte: size } }, { $inc: { storageBytes: -size } }).catch(() => {});
        throw error;
      }
    },
    async findFile(id) { const { db } = await connect(); return db.collection('portal_uploads.files').findOne({ _id: id }); },
    async downloadFile(id) {
      const { db } = await connect(); const { GridFSBucket } = await import('mongodb');
      const chunks = []; let size = 0;
      for await (const chunk of new GridFSBucket(db, { bucketName: 'portal_uploads' }).openDownloadStream(id)) {
        size += chunk.length;
        if (size > 5 * 1024 * 1024) throw new PortalError(413, 'The file is too large.');
        chunks.push(chunk);
      }
      return Buffer.concat(chunks);
    },
    async countSharedFiles(id) {
      const { db } = await connect();
      return db.collection('portal_uploads.files').countDocuments({ 'metadata.conversationId': id, 'metadata.messageId': { $ne: null } });
    },
    async resources(id) {
      const { db } = await connect();
      const sharedFiles = { 'metadata.conversationId': id, 'metadata.messageId': { $ne: null } };
      const [files, messages, fileCount] = await Promise.all([
        db.collection('portal_uploads.files').find(sharedFiles).sort({ 'metadata.createdAt': -1 }).limit(500).toArray(),
        db.collection('portal_messages').find({ conversationId: id, 'links.0': { $exists: true } })
          .sort({ createdAt: -1 }).limit(500).toArray(),
        db.collection('portal_uploads.files').countDocuments(sharedFiles),
      ]);
      return { fileCount, files: files.map(fileDescriptor), links: messages.flatMap(message => message.links.map(url => ({
        url, messageId: message._id, createdAt: message.createdAt, senderRole: message.senderRole }))) };
    },
    async getAvailability(now) {
      const { db } = await connect();
      const value = await db.collection('portal_settings').findOne({ _id: 'owner', expiresAt: { $gt: new Date(now) } });
      return value ? { status: value.status, message: value.message, updatedAt: value.updatedAt } : { status: 'away', message: 'Leave a message. I’ll reply when I’m back.', updatedAt: null };
    },
    async setAvailability(status, message, now) {
      const { db } = await connect();
      const value = { status, message, updatedAt: new Date(now), expiresAt: new Date(now + 15 * 60 * 1000) };
      await db.collection('portal_settings').updateOne({ _id: 'owner' }, { $set: value }, { upsert: true });
      return { status, message, updatedAt: value.updatedAt };
    },
    async heartbeat(now) {
      const { db } = await connect();
      await db.collection('portal_settings').updateOne({ _id: 'owner', status: { $in: ['available', 'busy'] }, expiresAt: { $gt: new Date(now) } },
        { $set: { expiresAt: new Date(now + 15 * 60 * 1000) } });
    },
  };
}
