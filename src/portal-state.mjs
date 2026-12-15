// Shared, side-effect-free rules for message order and retry identity.
export function compareMessages(a, b) {
  return a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);
}

export function messageCursor(message) {
  return message ? message.createdAt + '|' + message.id : null;
}

export function outgoingMessage(previous, conversationId, body, attachmentIds, createId) {
  if (previous?.conversationId === conversationId && previous.body === body
    && JSON.stringify(previous.attachmentIds) === JSON.stringify(attachmentIds)) return previous;
  return { id: createId(), conversationId, body, attachmentIds: [...attachmentIds] };
}

export function entryDraftAction(entry, email, composerText, loadedMessages) {
  if (entry?.email !== email || !entry.draft?.trim()) return 'ignore';
  if (loadedMessages.some(message => message.clientMessageId === entry.clientMessageId)) return 'clear';
  if (composerText?.trim() && composerText.trim() !== entry.draft.trim()) return 'clear';
  return 'send';
}

export function deliveredOutgoing(envelope, messages) {
  if (!envelope) return false;
  return messages.some(message => message.clientMessageId === envelope.id && message.body === envelope.body
    && JSON.stringify((message.attachments || []).map(file => file.id).sort())
      === JSON.stringify([...envelope.attachmentIds].sort()));
}
