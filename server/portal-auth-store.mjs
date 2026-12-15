import { randomUUID } from 'node:crypto';
import { PortalError } from './portal-security.mjs';

export function createAuthStore({ connect, ownerEmail, validUser, safeUser }) {
  async function transaction(action) {
    const { db, client } = await connect();
    const session = client.startSession();
    try { return await session.withTransaction(() => action(db, session), { writeConcern: { w: 'majority' } }); }
    finally { await session.endSession(); }
  }
  const version = user => user.authVersion || 0;
  return {
    async migrateLegacyRoles() {
      const { db } = await connect();
      const owner = await db.collection('portal_users').updateMany({ email: ownerEmail() }, { $set: { role: 'owner' } });
      const clients = await db.collection('portal_users').updateMany({ email: { $ne: ownerEmail() } }, { $set: { role: 'client' } });
      await db.collection('portal_users').updateMany({ authVersion: { $exists: false } }, { $set: { authVersion: 0 } });
      // Existing portal users were created only after an acknowledged OTP.
      await db.collection('portal_users').updateMany({ emailVerifiedAt: { $exists: false } },
        [{ $set: { emailVerifiedAt: { $ifNull: ['$createdAt', '$$NOW'] } } }]);
      return { updated: owner.modifiedCount + clients.modifiedCount };
    },
    async upsertUser(email, name, now) {
      if (email === ownerEmail()) throw new PortalError(403, 'The owner signs in with a password.');
      const { db } = await connect();
      const user = await db.collection('portal_users').findOneAndUpdate({ email },
        { $setOnInsert: { _id: randomUUID(), email, name, createdAt: new Date(now), authVersion: 0 },
          $set: { lastSeenAt: new Date(now), emailVerifiedAt: new Date(now), role: 'client' } },
        { upsert: true, returnDocument: 'after' });
      return safeUser(user);
    },
    async findUserByEmail(email) {
      const { db } = await connect();
      return safeUser(await db.collection('portal_users').findOne({ email }));
    },
    async createAuthSession({ family, access, refresh }) {
      await transaction(async (db, session) => {
        const user = safeUser(await db.collection('portal_users').findOne({ _id: family.userId }, { session }));
        if (!validUser(user) || version(user) !== family.authVersion || user.role !== family.role) throw new PortalError(401, 'Sign in again to continue.');
        await db.collection('portal_users').updateOne({ _id: user.id }, { $inc: { sessionIssueCount: 1 } }, { session });
        await db.collection('portal_auth_families').insertOne(family, { session });
        await db.collection('portal_access_tokens').insertOne(access, { session });
        await db.collection('portal_refresh_tokens').insertOne(refresh, { session });
      });
    },
    async findSession(accessHash, now) {
      const { db } = await connect();
      const access = await db.collection('portal_access_tokens').findOne({ _id: accessHash, expiresAt: { $gt: new Date(now) } });
      if (!access) return null;
      const family = await db.collection('portal_auth_families').findOne({ _id: access.familyId, revokedAt: null, expiresAt: { $gt: new Date(now) } });
      if (!family || family.userId !== access.userId) return null;
      const user = safeUser(await db.collection('portal_users').findOne({ _id: family.userId }));
      if (!validUser(user) || version(user) !== family.authVersion || user.role !== family.role) return null;
      return { ...user, sessionFamilyId: family._id, sessionCreatedAt: family.createdAt };
    },
    async rotateRefresh(oldHash, next, now) {
      return transaction(async (db, session) => {
        const old = await db.collection('portal_refresh_tokens').findOne({ _id: oldHash }, { session });
        if (!old) return null;
        const families = db.collection('portal_auth_families');
        const family = await families.findOne({ _id: old.familyId }, { session });
        if (!family || family.revokedAt || +family.expiresAt <= now) return null;
        if (old.usedAt || +old.expiresAt <= now) {
          await families.updateOne({ _id: family._id }, { $set: { revokedAt: new Date(now) } }, { session });
          return null;
        }
        const user = safeUser(await db.collection('portal_users').findOne({ _id: family.userId }, { session }));
        if (!validUser(user) || version(user) !== family.authVersion || user.role !== family.role || old.userId !== family.userId) {
          await families.updateOne({ _id: family._id }, { $set: { revokedAt: new Date(now) } }, { session });
          return null;
        }
        const claim = await db.collection('portal_refresh_tokens').updateOne({ _id: oldHash, usedAt: null }, { $set: { usedAt: new Date(now) } }, { session });
        if (claim.modifiedCount !== 1) return null;
        // Writes to the family serialize refresh, logout, and password changes.
        await families.updateOne({ _id: family._id }, { $set: { lastRotatedAt: new Date(now) }, $inc: { rotations: 1 } }, { session });
        const access = { ...next.access, familyId: family._id, userId: user.id,
          expiresAt: new Date(Math.min(+next.access.expiresAt, +family.expiresAt)) };
        const refresh = { ...next.refresh, familyId: family._id, userId: user.id, expiresAt: family.expiresAt, usedAt: null };
        await db.collection('portal_access_tokens').insertOne(access, { session });
        await db.collection('portal_refresh_tokens').insertOne(refresh, { session });
        return { ...user, sessionFamilyId: family._id, sessionCreatedAt: family.createdAt, refreshExpiresAt: family.expiresAt };
      });
    },
    async revokeFamilyByTokens(accessHash, refreshHash, now) {
      const { db } = await connect();
      const ids = [];
      if (accessHash) { const item = await db.collection('portal_access_tokens').findOne({ _id: accessHash }); if (item) ids.push(item.familyId); }
      if (refreshHash) { const item = await db.collection('portal_refresh_tokens').findOne({ _id: refreshHash }); if (item) ids.push(item.familyId); }
      if (ids.length) await db.collection('portal_auth_families').updateMany({ _id: { $in: ids } }, { $set: { revokedAt: new Date(now) } });
    },
    async setUserPassword(userId, expectedVersion, passwordHash, now) {
      return transaction(async (db, session) => {
        const users = db.collection('portal_users');
        const user = safeUser(await users.findOne({ _id: userId }, { session }));
        if (!validUser(user) || version(user) !== expectedVersion) throw new PortalError(409, 'Your account changed. Sign in again before updating your password.');
        const record = await users.findOneAndUpdate({ _id: userId }, { $set: { passwordHash, passwordChangedAt: new Date(now), authVersion: expectedVersion + 1 } }, { session, returnDocument: 'after' });
        await db.collection('portal_auth_families').updateMany({ userId }, { $set: { revokedAt: new Date(now) } }, { session });
        return safeUser(record);
      });
    },
    async bootstrapOwnerPassword(email, passwordHash, now) {
      if (email !== ownerEmail() || typeof passwordHash !== 'string' || !/^\$2[aby]\$12\$[./A-Za-z0-9]{53}$/.test(passwordHash)) throw new PortalError(400, 'The owner password setup is invalid.');
      return transaction(async (db, session) => {
        const users = db.collection('portal_users');
        const existing = await users.findOne({ email }, { session });
        const record = { _id: existing?._id || randomUUID(), email, name: existing?.name || 'Muhammad Ansar', role: 'owner',
          authVersion: (existing?.authVersion || 0) + 1, passwordHash, passwordChangedAt: new Date(now),
          emailVerifiedAt: existing?.emailVerifiedAt || new Date(now), createdAt: existing?.createdAt || new Date(now) };
        await users.updateOne({ email }, { $set: record, $unset: { disabledAt: '' } }, { upsert: true, session });
        await db.collection('portal_auth_families').updateMany({ userId: record._id }, { $set: { revokedAt: new Date(now) } }, { session });
        return safeUser(record);
      });
    },
  };
}
