import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { parseMessageSearch, parseMessageContext, messageSearchFilter, createMessageSearchStore,
  MESSAGE_SEARCH_MAX_TIME_MS } from '../server/portal-search.mjs';
import { encodeCursor, cursorFilter } from '../server/portal-cursor.mjs';
import { messageSearchParts, messageSearchSnippet } from '../src/portal-message-search.js';

test('message search accepts a bounded literal phrase and stable pagination, rejecting extra or repeated filters', () => {
  const cursor = encodeCursor({ _id: randomUUID(), createdAt: new Date('2026-11-27T10:00:00Z') });
  const parsed = parseMessageSearch(new URLSearchParams({ q: '  product notes  ', before: cursor, limit: '20' }));
  assert.equal(parsed.q, 'product notes'); assert.equal(parsed.limit, 20); assert.ok(parsed.before.id);
  for (const query of ['q=a', 'q=', 'q=ab&q=cd', 'q=ab&limit=21', 'q=ab&limit=2.5', 'q=ab&limit=01', 'q=ab&before=', 'q=ab&before=bad',
    'q%5B%24ne%5D=x', 'q=ab&conversationId=other', 'q=ab&%24where=true', 'q=ab%00', 'q=ab%0Acd', 'q=' + 'x'.repeat(81)]) {
    assert.throws(() => parseMessageSearch(new URLSearchParams(query)), error => error.status === 400, query);
  }
});

test('search metacharacters and operator-looking text remain literals inside a fixed conversation scope', () => {
  const id = randomUUID(), q = '.* [draft] ($ne)';
  const filter = messageSearchFilter(id, { q });
  assert.equal(filter.conversationId, id);
  const clauses = filter.$and[0].$or;
  assert.equal(clauses.length, 2);
  const expression = new RegExp(clauses[0].body.$regex, 'i');
  assert.equal(expression.test('Find ' + q + ' please'), true);
  assert.equal(expression.test('An unrelated private message'), false);
  assert.deepEqual(clauses[1]['attachments.name'], clauses[0].body);
  assert.equal(JSON.stringify(filter).includes('"$where"'), false);
  const before = { id: randomUUID(), createdAt: new Date('2026-11-27T10:00:00Z') };
  assert.deepEqual(messageSearchFilter(id, { q: 'notes', before }).$and[1], cursorFilter(before, 'before'));
});

test('message context accepts only one valid anchor identifier', () => {
  const id = randomUUID(); assert.equal(parseMessageContext(new URLSearchParams({ messageId: id.toUpperCase() })), id);
  for (const query of ['', 'messageId=bad', 'messageId=' + id + '&messageId=' + id, 'messageId=' + id + '&conversationId=other']) {
    assert.throws(() => parseMessageContext(new URLSearchParams(query)), error => error.status === 400);
  }
});

test('repository search bounds work and returns a continuation only when another match exists', async () => {
  const id = randomUUID(), rows = Array.from({ length: 21 }, (_, index) => ({ _id: randomUUID(), body: 'note ' + index, createdAt: new Date(1800000000000 - index) }));
  let limit;
  const store = createMessageSearchStore({ describeMessage: row => ({ id: row._id, body: row.body }),
    connect: async () => ({ db: { collection(name) { assert.equal(name, 'portal_messages'); return {
      find(filter, options) {
        assert.equal(filter.conversationId, id); assert.deepEqual(options, { maxTimeMS: MESSAGE_SEARCH_MAX_TIME_MS });
        return { sort(sort) { assert.deepEqual(sort, { createdAt: -1, _id: -1 }); return this; },
          limit(value) { limit = value; return this; }, async toArray() { return rows; } };
      },
    }; } } }),
  });
  const result = await store.searchMessages(id, { q: 'note', limit: 20 });
  assert.equal(limit, 21); assert.equal(result.messages.length, 20); assert.equal(result.hasMore, true);
  assert.equal(result.nextCursor, encodeCursor(rows[19]));
  rows.splice(4); const final = await store.searchMessages(id, { q: 'note', limit: 20 });
  assert.equal(final.hasMore, false); assert.equal(final.nextCursor, null); assert.equal(final.messages.length, 4);
});

test('context looks up the anchor in its conversation and bounds both neighboring reads without mutations', async () => {
  const id = randomUUID(), anchor = { _id: randomUUID(), createdAt: new Date('2026-11-27T10:00:00Z') };
  const before = Array.from({ length: 6 }, (_, i) => ({ _id: 'before-' + i }));
  const after = Array.from({ length: 6 }, (_, i) => ({ _id: 'after-' + i }));
  let reads = 0;
  const store = createMessageSearchStore({ describeMessage: row => ({ id: row._id }), connect: async () => ({ db: { collection(name) {
    assert.equal(name, 'portal_messages'); return {
      async findOne(filter, options) {
        assert.deepEqual(filter, { _id: anchor._id, conversationId: id }); assert.equal(options.maxTimeMS, 2000); return anchor;
      },
      find(filter, options) {
        assert.equal(filter.conversationId, id); assert.equal(options.maxTimeMS, 2000); const index = reads++;
        return { sort(sort) { assert.equal(sort.createdAt, index === 0 ? -1 : 1); return this; },
          limit(limit) { assert.equal(limit, 6); return this; }, async toArray() { return index === 0 ? before : after; } };
      },
    };
  } } }) });
  const result = await store.messageContext(id, anchor._id);
  assert.equal(result.messages.length, 11); assert.equal(result.messages[5].id, anchor._id);
  assert.equal(result.messages[0].id, 'before-4'); assert.equal(result.messages[10].id, 'after-4');
  assert.equal(result.hasBefore, true); assert.equal(result.hasAfter, true);
  const missing = createMessageSearchStore({ describeMessage: row => row, connect: async () => ({ db: { collection: () => ({ findOne: async () => null }) } }) });
  await assert.rejects(missing.messageContext(id, randomUUID()), error => error.status === 404);
});

test('highlights preserve literal text including markup and cap repeated matches', () => {
  const text = '<script>not executed</script> .* DRAFT draft';
  for (const query of ['.*', '<script>', 'draft']) {
    const parts = messageSearchParts(text, query);
    assert.equal(parts.map(part => part.text).join(''), text);
    assert.ok(parts.some(part => part.match));
  }
  const repeated = messageSearchParts('aa '.repeat(1000), 'aa');
  assert.equal(repeated.filter(part => part.match).length, 40);
  assert.equal(repeated.map(part => part.text).join(''), 'aa '.repeat(1000));
  assert.equal(messageSearchParts('safe', '[').map(part => part.text).join(''), 'safe');
});

test('result snippets surface distant matches without cutting a surrogate pair', () => {
  const text = 'a'.repeat(400) + '📄'.repeat(4) + ' project brief ' + 'z'.repeat(400);
  const snippet = messageSearchSnippet(text, 'project brief');
  assert.ok(snippet.includes('project brief')); assert.ok(snippet.startsWith('…')); assert.ok(snippet.endsWith('…'));
  assert.ok(snippet.length <= 244);
  assert.equal(messageSearchSnippet('Short message', 'message'), 'Short message');
  assert.equal(messageSearchParts('', 'notes')[0].text, '');
});
