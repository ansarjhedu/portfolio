// Private drafts are scoped to both the participant and conversation. A
// browser switching accounts must never reuse the previous participant's text.
export function conversationDraftKey(prefix, userId, conversationId) {
  if (!['portal-compose:', 'portal-outbox:', 'portal-files:'].includes(prefix) || !userId || !conversationId) throw new TypeError('Choose a participant and conversation for the draft.');
  return prefix + userId + ':' + conversationId;
}
export function shouldAcceptProjectSnapshot(current, incoming, saving, conflict) {
  return Boolean(incoming && Number.isSafeInteger(incoming.version) && incoming.version >= (current?.version || 0) && (!saving || conflict));
}

const scalarInputTypes = new Set(['text', 'search', 'email', 'url', 'tel', 'number', 'date', 'datetime-local', 'month', 'week', 'time', 'hidden']);
// FormData omits disabled controls. Project forms are temporarily disabled while
// saving, but their values must still survive a failed request and re-render.
export function projectFormValues(controls) {
  const values = {};
  for (const control of Array.from(controls || [])) {
    if (!control || typeof control !== 'object' || Array.isArray(control)) continue;
    const { name, value, tagName } = control;
    if (typeof name !== 'string' || !/^[A-Za-z][A-Za-z0-9_]{0,79}$/.test(name)
      || Object.hasOwn(Object.prototype, name) || typeof value !== 'string' || typeof tagName !== 'string') continue;
    const tag = tagName.toUpperCase();
    if (!['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) continue;
    if (tag === 'INPUT' && (typeof control.type !== 'string' || !scalarInputTypes.has(control.type.toLowerCase()))) continue;
    values[name] = value;
  }
  return values;
}
