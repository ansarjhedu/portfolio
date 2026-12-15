import { PortalError } from './portal-security.mjs';
import { encodeCursor, cursorFilter } from './portal-cursor.mjs';

export const ABANDONED_UPLOAD_HOURS = 24;
const abandonedBefore = now => new Date(now - ABANDONED_UPLOAD_HOURS * 60 * 60 * 1000);
const inquiryDescriptor = value => value && ({
  id: value._id, intent: value.intent, name: value.name, email: value.email,
  company: value.company || '', timeline: value.timeline || '', message: value.message,
  status: ['new', 'read', 'archived'].includes(value.status) ? value.status : 'new', createdAt: value.createdAt,
});

export function createManagementStore({ connect, environment }) {
  function inquiries(db) {
    const collection = environment.MONGODB_COLLECTION?.trim() || 'contact_inquiries';
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(collection)) throw new PortalError(503, 'Inquiry storage is unavailable.');
    return db.collection(collection);
  }
  async function transaction(action) {
    const { db, client } = await connect();
    const session = client.startSession();
    try { return await session.withTransaction(() => action(db, session), { writeConcern: { w: 'majority' } }); }
    finally { await session.endSession(); }
  }
  async function removeFile(fileId, { user, cutoff } = {}) {
    return transaction(async (db, session) => {
      const files = db.collection('portal_uploads.files');
      const file = await files.findOne({ _id: fileId }, { session });
      if (!file) return { deleted: false, freedBytes: 0 };
      if (cutoff && (file.metadata?.messageId || !(file.uploadDate <= cutoff))) return { deleted: false, freedBytes: 0 };
      const conversation = await db.collection('portal_conversations').findOne({ _id: file.metadata?.conversationId }, { session });
      if (user && (!conversation || (user.role !== 'owner' && (conversation.clientId !== user.id || file.metadata.uploaderId !== user.id)))) {
        throw new PortalError(404, 'This file could not be found.');
      }
      const size = file.length;
      if (!Number.isSafeInteger(size) || size < 0) throw new PortalError(503, 'The file could not be removed.');
      let bytes = conversation?.storageBytes;
      if (conversation && bytes === undefined) {
        const total = await files.aggregate([
          { $match: { 'metadata.conversationId': conversation._id } },
          { $group: { _id: null, bytes: { $sum: '$length' } } },
        ], { session }).next();
        bytes = total?.bytes || 0;
      }
      if (conversation && (!Number.isSafeInteger(bytes) || bytes < size)) throw new PortalError(503, 'Storage accounting needs review before this file can be removed.');
      // Manual metadata/chunk deletion keeps the quota and message references in
      // the same transaction. A concurrent send also writes these documents,
      // so it retries rather than publishing a reference to a removed file.
      await files.deleteOne({ _id: fileId }, { session });
      await db.collection('portal_uploads.chunks').deleteMany({ files_id: fileId }, { session });
      await db.collection('portal_messages').updateMany(
        { conversationId: file.metadata.conversationId, 'attachments.id': fileId },
        { $pull: { attachments: { id: fileId } }, $inc: { removedAttachmentCount: 1 } }, { session });
      if (conversation) await db.collection('portal_conversations').updateOne({ _id: conversation._id },
        { $set: { storageBytes: bytes - size } }, { session });
      return { deleted: true, freedBytes: size };
    });
  }
  return {
    async listInquiries({ status = 'new', cursor, limit = 25 }) {
      const { db } = await connect();
      const collection = inquiries(db);
      const statusFilter = status === 'all' ? {} : status === 'new'
        ? { $or: [{ status: 'new' }, { status: { $exists: false } }] } : { status };
      const filter = cursor ? { $and: [statusFilter, cursorFilter(cursor, 'before')] } : statusFilter;
      const [records, groups] = await Promise.all([
        collection.find(filter).sort({ createdAt: -1, _id: -1 }).limit(limit + 1).toArray(),
        collection.aggregate([{ $group: { _id: { $ifNull: ['$status', 'new'] }, count: { $sum: 1 } } }]).toArray(),
      ]);
      const counts = { all: 0, new: 0, read: 0, archived: 0 };
      for (const group of groups) { counts.all += group.count; if (['new', 'read', 'archived'].includes(group._id)) counts[group._id] += group.count; }
      const hasMore = records.length > limit, page = records.slice(0, limit);
      return { items: page.map(inquiryDescriptor), counts, hasMore, nextCursor: hasMore ? encodeCursor(page.at(-1)) : null };
    },
    async setInquiryStatus(id, status, now) {
      const { db } = await connect();
      const item = await inquiries(db).findOneAndUpdate({ _id: id },
        { $set: { status, updatedAt: new Date(now) } }, { returnDocument: 'after' });
      if (!item) throw new PortalError(404, 'This inquiry could not be found.');
      return inquiryDescriptor(item);
    },
    async deleteInquiry(id) {
      return transaction(async (db, session) => {
        const result = await inquiries(db).deleteOne({ _id: id }, { session });
        if (!result.deletedCount) throw new PortalError(404, 'This inquiry could not be found.');
        // Remove queued alert metadata along with the source record.
        await db.collection('notification_jobs').deleteMany({ kind: 'inquiry', sourceId: id }, { session });
        return { deleted: true };
      });
    },
    deleteFile(fileId, user) { return removeFile(fileId, { user }); },
    async storageSummary(now) {
      const { db } = await connect();
      const cutoff = abandonedBefore(now);
      const groups = await db.collection('portal_uploads.files').aggregate([
        { $group: {
          _id: null, totalFiles: { $sum: 1 }, totalBytes: { $sum: '$length' },
          sharedFiles: { $sum: { $cond: [{ $ne: [{ $ifNull: ['$metadata.messageId', null] }, null] }, 1, 0] } },
          sharedBytes: { $sum: { $cond: [{ $ne: [{ $ifNull: ['$metadata.messageId', null] }, null] }, '$length', 0] } },
          cleanupEligibleFiles: { $sum: { $cond: [{ $and: [{ $eq: [{ $ifNull: ['$metadata.messageId', null] }, null] }, { $lte: ['$uploadDate', cutoff] }] }, 1, 0] } },
          cleanupEligibleBytes: { $sum: { $cond: [{ $and: [{ $eq: [{ $ifNull: ['$metadata.messageId', null] }, null] }, { $lte: ['$uploadDate', cutoff] }] }, '$length', 0] } },
        } },
      ]).toArray();
      const { _id, ...summary } = groups[0] || { totalFiles: 0, totalBytes: 0, sharedFiles: 0, sharedBytes: 0, cleanupEligibleFiles: 0, cleanupEligibleBytes: 0 };
      return { ...summary, abandonedFiles: summary.totalFiles - summary.sharedFiles, abandonedBytes: summary.totalBytes - summary.sharedBytes,
        abandonedUploadHours: ABANDONED_UPLOAD_HOURS, conversationLimitBytes: 100 * 1024 * 1024 };
    },
    async cleanupAbandonedUploads({ now = Date.now(), limit = 100 } = {}) {
      if (!Number.isInteger(limit) || limit < 1 || limit > 1000) throw new PortalError(400, 'Choose a cleanup limit from 1 to 1000.');
      const { db } = await connect();
      const cutoff = abandonedBefore(now);
      // GridFS uploadDate is written only after a stream is complete. In-flight
      // chunks are never cleanup candidates, even when the upload is slow.
      const candidates = await db.collection('portal_uploads.files').find({ 'metadata.messageId': null, uploadDate: { $lte: cutoff } })
        .sort({ uploadDate: 1, _id: 1 }).limit(limit + 1).project({ _id: 1 }).toArray();
      let deletedFiles = 0, freedBytes = 0;
      for (const candidate of candidates.slice(0, limit)) {
        const removed = await removeFile(candidate._id, { cutoff });
        if (removed.deleted) { deletedFiles++; freedBytes += removed.freedBytes; }
      }
      return { deletedFiles, freedBytes, hasMore: candidates.length > limit };
    },
  };
}
