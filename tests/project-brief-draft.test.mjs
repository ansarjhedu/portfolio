import test from 'node:test';
import assert from 'node:assert/strict';
import { createBriefDraftStore, compareBriefValues, briefDraftRecovery } from '../src/project-brief-draft.mjs';

const client = { id: 'client-a', role: 'client' }, other = { id: 'client-b', role: 'client' }, owner = { id: 'owner', role: 'owner' };
const now = +new Date('2026-11-27T16:00:00.000Z');
const values = { goal: 'Publish customer reviews', requirements: 'Reusable widget\nModeration controls', targetDate: '2027-02-01', budget: 'USD 2,000', referenceSlug: 'echo-stream' };
function storage() {
  const items = new Map();
  return { items, get length() { return items.size; }, key(index) { return [...items.keys()][index] ?? null; },
    getItem(key) { return items.get(key) ?? null; }, setItem(key, value) { items.set(key, String(value)); }, removeItem(key) { items.delete(key); } };
}
const store = backend => createBriefDraftStore({ storage: backend, now: () => now });

test('a new page recovers only the matching client and conversation, without sharing draft contents', () => {
  const backend = storage(), first = store(backend);
  const saved = first.save(client, 'chat-a', { values, version: 3 });
  assert.deepEqual(saved, { values, version: 3, savedAt: new Date(now).toISOString() });
  assert.equal(first.isPersistent(client, 'chat-a'), true);
  assert.ok(![...backend.items.values()][0].includes('client-a'));
  const nextPage = store(backend);
  assert.deepEqual(nextPage.load(client, 'chat-a'), saved);
  assert.equal(nextPage.load(other, 'chat-a'), null);
  assert.equal(nextPage.load(client, 'chat-b'), null);
  assert.equal(nextPage.load(owner, 'chat-a'), null);
  assert.equal(nextPage.load(null, 'chat-a'), null);
  assert.equal(nextPage.save(owner, 'chat-a', { values, version: 0 }), null);
  assert.equal(nextPage.remove(owner, 'chat-a'), false);
  saved.values.goal = 'Caller mutation';
  assert.equal(first.load(client, 'chat-a').values.goal, values.goal);
});

test('participant and conversation delimiters cannot collide, and invalid identities never touch storage', () => {
  const backend = storage(), drafts = store(backend);
  const a = { id: 'a:b', role: 'client' }, b = { id: 'a', role: 'client' };
  drafts.save(a, 'c', { values, version: 0 });
  drafts.save(b, 'b:c', { values: { ...values, goal: 'Separate client' }, version: 0 });
  assert.equal(drafts.load(a, 'c').values.goal, values.goal);
  assert.equal(drafts.load(b, 'b:c').values.goal, 'Separate client');
  const count = backend.length;
  for (const user of [{ role: 'client' }, { id: {}, role: 'client' }, { id: ' client', role: 'client' }, { id: 'x', role: 'admin' }]) {
    assert.equal(drafts.save(user, 'c', { values, version: 0 }), null);
  }
  assert.equal(drafts.save(client, { $ne: null }, { values, version: 0 }), null);
  assert.equal(backend.length, count);
});

test('malformed, operator-shaped, oversized, and unknown-field records are rejected without affecting other keys', () => {
  const backend = storage(), drafts = store(backend);
  drafts.save(client, 'chat-a', { values, version: 2 });
  const key = [...backend.items.keys()][0], foreign = 'other-application';
  backend.setItem(foreign, 'keep');
  for (const raw of [
    '{bad', JSON.stringify([]),
    JSON.stringify({ values, version: -1, savedAt: new Date(now).toISOString() }),
    JSON.stringify({ values, version: 1.5, savedAt: new Date(now).toISOString() }),
    JSON.stringify({ values, version: 1, savedAt: '2026-02-30T12:00:00.000Z' }),
    JSON.stringify({ values, version: 1, savedAt: 'not-a-time' }),
    JSON.stringify({ values: { ...values, goal: { $ne: null } }, version: 1, savedAt: new Date(now).toISOString() }),
    JSON.stringify({ values: { ...values, role: 'owner' }, version: 1, savedAt: new Date(now).toISOString() }),
    JSON.stringify({ values: { ...values, requirements: 'a'.repeat(4001) }, version: 1, savedAt: new Date(now).toISOString() }),
    JSON.stringify({ values: { goal: 'Incomplete record' }, version: 1, savedAt: new Date(now).toISOString() }),
    JSON.stringify({ values, version: 1, savedAt: new Date(now).toISOString(), role: 'owner' }),
    'x'.repeat(40001),
  ]) {
    backend.setItem(key, raw);
    assert.equal(store(backend).load(client, 'chat-a'), null);
    assert.equal(backend.getItem(key), null);
    assert.equal(backend.getItem(foreign), 'keep');
  }
  for (const input of [
    { values: { ...values, goal: { $ne: null } }, version: 1 },
    { values, version: Number.MAX_SAFE_INTEGER + 1 },
    { values, version: 1, role: 'owner' },
    { values: JSON.parse('{"__proto__":{"role":"owner"}}'), version: 1 },
  ]) assert.equal(drafts.save(client, 'chat-a', input), null);
});

test('blocked storage retains current-page edits, never lets stale persisted text win, and reports the limit', () => {
  const backend = storage(), drafts = store(backend);
  drafts.save(client, 'chat-a', { values, version: 1 });
  backend.setItem = () => { throw new Error('Quota exceeded'); };
  const edited = { ...values, goal: 'Current unsent edits' };
  const saved = drafts.save(client, 'chat-a', { values: edited, version: 1 });
  assert.deepEqual(drafts.load(client, 'chat-a'), saved);
  assert.equal(drafts.isPersistent(client, 'chat-a'), false);
  assert.equal(store(backend).load(client, 'chat-a').values.goal, values.goal);
  backend.removeItem = () => { throw new Error('Blocked'); };
  assert.equal(drafts.remove(client, 'chat-a'), false);
  assert.equal(drafts.load(client, 'chat-a'), null);
  const memoryOnly = store(null);
  assert.ok(memoryOnly.save(client, 'chat-a', { values, version: 1 }));
  assert.equal(memoryOnly.isPersistent(client, 'chat-a'), false);
  assert.equal(memoryOnly.load(client, 'chat-a').values.goal, values.goal);
  assert.equal(memoryOnly.remove(client, 'chat-a'), true);
  assert.equal(memoryOnly.load(client, 'chat-a'), null);
});

test('every brief field enforces its own storage bound while keeping text and an intentional blank draft intact', () => {
  const drafts = store(null);
  for (const [field, maximum] of Object.entries({ goal: 1000, requirements: 4000, targetDate: 10, budget: 120, referenceSlug: 80 })) {
    const boundary = { ...values, [field]: 'a'.repeat(maximum) };
    assert.ok(drafts.save(client, 'chat-a', { values: boundary, version: 1 }), field);
    assert.equal(drafts.save(client, 'chat-a', { values: { ...boundary, [field]: 'a'.repeat(maximum + 1) }, version: 1 }), null, field);
    assert.deepEqual(drafts.load(client, 'chat-a').values, boundary);
  }
  const plain = { ...values, goal: '<script>not executed</script>', requirements: '{"$ne":null} is plain brief text' };
  assert.deepEqual(drafts.save(client, 'chat-a', { values: plain, version: 1 }).values, plain);
  const cleared = drafts.save(client, 'chat-a', { values: {}, version: 1 });
  assert.ok(Object.values(cleared.values).every(value => value === ''));
  assert.deepEqual(briefDraftRecovery(cleared, values, 1), { shouldRestore: true, needsReview: false });
});

test('read failures use a defensive copy of in-page data and do not claim persistent recovery', () => {
  const backend = storage(), drafts = store(backend);
  drafts.save(client, 'chat-a', { values, version: 4 });
  backend.getItem = () => { throw new Error('Security error'); };
  const recovered = drafts.load(client, 'chat-a');
  assert.deepEqual(recovered.values, values);
  recovered.values.goal = 'Outside mutation';
  assert.equal(drafts.load(client, 'chat-a').values.goal, values.goal);
  assert.equal(drafts.isPersistent(client, 'chat-a'), false);
});

test('sign-out cleanup removes all of that client’s brief drafts while preserving other clients and unrelated storage', () => {
  const backend = storage(), drafts = store(backend);
  drafts.save(client, 'chat-a', { values, version: 1 }); drafts.save(client, 'chat-b', { values, version: 1 });
  drafts.save(other, 'chat-a', { values, version: 1 }); backend.setItem('unrelated-preference', 'keep');
  const freshPage = store(backend);
  assert.equal(freshPage.clearUser(owner), false);
  assert.equal(freshPage.clearUser(client), true);
  assert.equal(freshPage.load(client, 'chat-a'), null); assert.equal(freshPage.load(client, 'chat-b'), null);
  assert.deepEqual(freshPage.load(other, 'chat-a').values, values);
  assert.equal(backend.getItem('unrelated-preference'), 'keep');
  assert.equal(backend.length, 2);
});

test('recovery skips acknowledged text but preserves stale draft edits for explicit review', () => {
  const drafts = store(null), draft = drafts.save(client, 'chat-a', { values, version: 3 });
  assert.equal(compareBriefValues(values, { ...values, goal: '  ' + values.goal + '\n' }), true);
  assert.equal(compareBriefValues(values, { ...values, requirements: 'Changed' }), false);
  assert.equal(compareBriefValues(values, { ...values, goal: { $ne: null } }), false);
  assert.deepEqual(briefDraftRecovery(draft, values, 4), { shouldRestore: false, needsReview: false });
  assert.deepEqual(briefDraftRecovery(draft, { ...values, goal: 'Server changes' }, 4), { shouldRestore: true, needsReview: true });
  assert.deepEqual(briefDraftRecovery(draft, { ...values, goal: 'Older value' }, 3), { shouldRestore: true, needsReview: false });
  assert.deepEqual(briefDraftRecovery(draft, { ...values, goal: 'Older value' }, 2), { shouldRestore: true, needsReview: true });
  assert.deepEqual(briefDraftRecovery({ ...draft, version: -1 }, {}, 0), { shouldRestore: false, needsReview: false });
});
