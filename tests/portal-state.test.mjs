import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { outgoingMessage, entryDraftAction, compareMessages, messageCursor, deliveredOutgoing } from '../src/portal-state.mjs';
import { parseCursor, encodeCursor } from '../server/portal-cursor.mjs';

test('an uncertain send keeps the same retry identity after a storage round trip', () => {
  const id = randomUUID(), conversation = randomUUID(), file = randomUUID();
  const outgoing = outgoingMessage(null, conversation, 'Project brief', [file], () => id);
  const restored = JSON.parse(JSON.stringify(outgoing));
  assert.equal(outgoingMessage(restored, conversation, 'Project brief', [file], () => assert.fail('must reuse retry ID')), restored);
  for (const [scope, body, files] of [[conversation, 'Edited brief', [file]], [randomUUID(), 'Project brief', [file]], [conversation, 'Project brief', []]]) {
    assert.notEqual(outgoingMessage(restored, scope, body, files, randomUUID).id, id);
  }
});

test('entry draft reconciliation preserves newer work and recognizes manual retry acknowledgments', () => {
  const entry = { email: 'client@example.test', draft: 'The original brief.', clientMessageId: randomUUID() };
  assert.equal(entryDraftAction(entry, entry.email, '', []), 'send');
  assert.equal(entryDraftAction(entry, entry.email, 'A newer unsent message.', []), 'clear');
  assert.equal(entryDraftAction(entry, entry.email, entry.draft, [{ clientMessageId: entry.clientMessageId }]), 'clear');
  assert.equal(entryDraftAction(entry, 'another@example.test', '', []), 'ignore');
});

test('history receipts reconcile only the same outgoing body and attachments', () => {
  const envelope = { id: randomUUID(), body: 'Brief', attachmentIds: [randomUUID(), randomUUID()] };
  const message = { clientMessageId: envelope.id, body: envelope.body, attachments: envelope.attachmentIds.toReversed().map(id => ({ id })) };
  assert.equal(deliveredOutgoing(envelope, [message]), true);
  assert.equal(deliveredOutgoing(envelope, [{ ...message, clientMessageId: randomUUID() }]), false);
  assert.equal(deliveredOutgoing(envelope, [{ ...message, body: 'New brief' }]), false);
  assert.equal(deliveredOutgoing(envelope, [{ ...message, attachments: [] }]), false);
});

test('compound cursors round-trip timestamp ties and reject untrusted cursor shapes', () => {
  const timestamp = '2026-11-25T18:00:00.000Z';
  const messages = [2, 1].map(value => ({ id: '00000000-0000-4000-8000-' + String(value).padStart(12, '0'), createdAt: timestamp }));
  assert.equal(messages.sort(compareMessages)[0].id, '00000000-0000-4000-8000-000000000001');
  for (const message of messages) {
    const cursor = messageCursor(message), parsed = parseCursor(cursor);
    assert.equal(encodeCursor({ _id: parsed.id, createdAt: parsed.createdAt }), cursor);
  }
  for (const value of [{ $gt: '' }, '2026-11-25T18:00:00.000Z', timestamp + '|not-a-uuid', 'x'.repeat(500), '2026-02-30T18:00:00.000Z|' + randomUUID()]) {
    assert.throws(() => parseCursor(value));
  }
});
