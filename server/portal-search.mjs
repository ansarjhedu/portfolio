import { PortalError, plainText, uuidPattern } from './portal-security.mjs';
import { parseCursor, encodeCursor, cursorFilter } from './portal-cursor.mjs';

export const MESSAGE_SEARCH_LIMIT = 20;
export const MESSAGE_CONTEXT_RADIUS = 5;
export const MESSAGE_SEARCH_MAX_TIME_MS = 2000;

function parameters(params, allowed) {
  const seen = new Set();
  for (const [key] of params) {
    if (!allowed.includes(key) || seen.has(key)) throw new PortalError(400, 'The search contains unsupported or repeated fields.');
    seen.add(key);
  }
}
export function parseMessageSearch(params) {
  parameters(params, ['q', 'before', 'limit']);
  const q = plainText(params.get('q'), { min: 2, max: 80, multiline: false });
  const size = params.get('limit');
  if (size !== null && !/^(?:[1-9]|1[0-9]|20)$/.test(size)) throw new PortalError(400, 'Choose a search limit from 1 to 20.');
  const before = params.get('before');
  if (before === '') throw new PortalError(400, 'The message cursor is invalid.');
  return { q, limit: size === null ? MESSAGE_SEARCH_LIMIT : Number(size), before: parseCursor(before) };
}
export function parseMessageContext(params) {
  parameters(params, ['messageId']);
  const messageId = params.get('messageId');
  if (!uuidPattern.test(messageId || '')) throw new PortalError(400, 'Choose a valid message.');
  return messageId.toLowerCase();
}
export function literalSearchPattern(value) {
  return plainText(value, { min: 2, max: 80, multiline: false }).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
export function messageSearchFilter(conversationId, { q, before }) {
  const pattern = literalSearchPattern(q);
  const clauses = [{ $or: [
    { body: { $regex: pattern, $options: 'i' } },
    { 'attachments.name': { $regex: pattern, $options: 'i' } },
  ] }];
  if (before) clauses.push(cursorFilter(before, 'before'));
  return { conversationId, $and: clauses };
}

// Both paths are called only after the handler authorizes this conversation.
// Every query repeats the fixed conversation scope, including the anchor read.
export function createMessageSearchStore({ connect, describeMessage }) {
  return {
    async searchMessages(conversationId, options) {
      const { db } = await connect();
      const results = await db.collection('portal_messages').find(messageSearchFilter(conversationId, options), { maxTimeMS: MESSAGE_SEARCH_MAX_TIME_MS })
        .sort({ createdAt: -1, _id: -1 }).limit(options.limit + 1).toArray();
      const hasMore = results.length > options.limit, page = results.slice(0, options.limit);
      return { messages: page.map(describeMessage), hasMore, nextCursor: hasMore ? encodeCursor(page.at(-1)) : null };
    },
    async messageContext(conversationId, messageId) {
      const { db } = await connect(), collection = db.collection('portal_messages');
      const anchor = await collection.findOne({ _id: messageId, conversationId }, { maxTimeMS: MESSAGE_SEARCH_MAX_TIME_MS });
      if (!anchor) throw new PortalError(404, 'This message could not be found.');
      const cursor = { id: anchor._id, createdAt: anchor.createdAt };
      const [before, after] = await Promise.all([
        collection.find({ conversationId, ...cursorFilter(cursor, 'before') }, { maxTimeMS: MESSAGE_SEARCH_MAX_TIME_MS })
          .sort({ createdAt: -1, _id: -1 }).limit(MESSAGE_CONTEXT_RADIUS + 1).toArray(),
        collection.find({ conversationId, ...cursorFilter(cursor, 'after') }, { maxTimeMS: MESSAGE_SEARCH_MAX_TIME_MS })
          .sort({ createdAt: 1, _id: 1 }).limit(MESSAGE_CONTEXT_RADIUS + 1).toArray(),
      ]);
      return {
        messages: [...before.slice(0, MESSAGE_CONTEXT_RADIUS).reverse(), anchor, ...after.slice(0, MESSAGE_CONTEXT_RADIUS)].map(describeMessage),
        anchorId: messageId, hasBefore: before.length > MESSAGE_CONTEXT_RADIUS, hasAfter: after.length > MESSAGE_CONTEXT_RADIUS,
      };
    },
  };
}
