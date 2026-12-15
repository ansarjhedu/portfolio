import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { emptyProjectWorkspace, applyProjectOperation, validateProjectOperation, MAX_PROJECT_MILESTONES } from '../server/project-workspace.mjs';
import { resolveCaseReference, appendCaseReference } from '../src/portal-context.mjs';
import { conversationDraftKey, shouldAcceptProjectSnapshot, projectFormValues } from '../src/project-workspace-state.mjs';

const owner = { id: randomUUID(), name: 'Ansar', role: 'owner' }, client = { id: randomUUID(), name: 'Example Client', role: 'client' };
const time = +new Date('2026-11-26T12:00:00Z');
const summary = { title: 'Storefront refresh', scope: 'Theme sections and product configuration.', deliverables: 'Reusable template\nVariant inputs', nextAction: 'Review the first template.' };
function state() {
  let project = emptyProjectWorkspace(randomUUID());
  return { get project() { return project; },
    apply(operation, fields = {}, actor = owner) {
      const result = applyProjectOperation(project, { operation, expectedVersion: project.version, ...fields }, actor, time);
      project = result.project; return result;
    } };
}
const status = code => error => error.status === code;
test('private drafts stay participant-scoped and stale reads cannot replace a saved project', () => {
  assert.notEqual(conversationDraftKey('portal-compose:', owner.id, 'same-chat'), conversationDraftKey('portal-compose:', client.id, 'same-chat'));
  assert.notEqual(conversationDraftKey('portal-compose:', client.id, 'first-chat'), conversationDraftKey('portal-compose:', client.id, 'second-chat'));
  assert.throws(() => conversationDraftKey('portal-compose:', '', 'chat'));
  assert.equal(shouldAcceptProjectSnapshot({ version: 3 }, { version: 2 }, false, false), false);
  assert.equal(shouldAcceptProjectSnapshot({ version: 3 }, { version: 3 }, true, false), false);
  assert.equal(shouldAcceptProjectSnapshot({ version: 3 }, { version: 4 }, false, false), true);
  assert.equal(shouldAcceptProjectSnapshot({ version: 3 }, { version: 4 }, true, true), true);
});

test('failed-save capture preserves temporarily disabled brief fields, empty values, and line breaks', () => {
  const controls = [
    { tagName: 'TEXTAREA', name: 'goal', value: 'Refresh the storefront', disabled: true },
    { tagName: 'TEXTAREA', name: 'requirements', value: 'Reusable sections\nPreserve editor controls\n', disabled: true },
    { tagName: 'INPUT', type: 'date', name: 'targetDate', value: '', disabled: true },
    { tagName: 'INPUT', type: 'text', name: 'budget', value: '', disabled: true },
    { tagName: 'INPUT', type: 'text', name: 'referenceSlug', value: 'lily-charmed', readOnly: true, disabled: true },
    { tagName: 'BUTTON', type: 'submit', name: 'save', value: 'Save brief', disabled: true },
  ];
  const expected = { goal: 'Refresh the storefront', requirements: 'Reusable sections\nPreserve editor controls\n', targetDate: '', budget: '', referenceSlug: 'lily-charmed' };
  // Browser FormData would omit all of these controls while the request is busy.
  assert.deepEqual(Object.fromEntries(controls.filter(control => !control.disabled).map(control => [control.name, control.value])), {});
  assert.deepEqual(projectFormValues(controls), expected);
  assert.deepEqual(projectFormValues(controls.map(control => ({ ...control, disabled: false }))), expected);
});

test('project form capture includes scalar controls and excludes action, file, and non-scalar inputs', () => {
  const input = (name, value, type = 'text') => ({ tagName: 'INPUT', type, name, value });
  const values = projectFormValues([
    input('title', 'Initial title'), input('title', 'Updated title'),
    { tagName: 'SELECT', name: 'status', value: 'ready_for_review', disabled: true },
    input('dueDate', '2027-03-15', 'date'),
    ...['button', 'submit', 'reset', 'file', 'checkbox', 'radio', 'image', 'password'].map(type => input(type, 'ignore', type)),
    { tagName: 'BUTTON', name: 'action', value: 'save' },
    { tagName: 'FIELDSET', name: 'group', value: 'ignore' },
  ]);
  assert.deepEqual(values, { title: 'Updated title', status: 'ready_for_review', dueDate: '2027-03-15' });
});

test('malformed project controls and prototype or operator names cannot pollute captured values', () => {
  const control = (name, value = 'ignore') => ({ tagName: 'INPUT', type: 'text', name, value });
  const values = projectFormValues([
    ...['__proto__', 'constructor', 'prototype.value', '$where', 'goal.$ne', '', ' goal', 'toString', 'hasOwnProperty'].map(name => control(name)),
    control(['goal']), control({ $ne: null }), control('goal', { $ne: null }), control('requirements', ['not text']),
    control('budget', null), { name: 'goal', value: 'invalid tag', tagName: {} }, null, ['invalid'],
    control('goal', 'Keep this value'),
  ]);
  assert.deepEqual(values, { goal: 'Keep this value' });
  assert.equal(Object.getPrototypeOf(values), Object.prototype);
  assert.equal(Object.hasOwn(values, '__proto__'), false);
  assert.equal(Object.hasOwn(values, 'constructor'), false);
  assert.deepEqual(projectFormValues(null), {});
});

test('case-study context accepts only a known slug and preserves existing drafts', () => {
  const catalog = [{ slug: 'echo-stream', name: 'EchoStream' }];
  const reference = resolveCaseReference('?project=echo-stream&title=Injected', catalog);
  assert.deepEqual(reference, { slug: 'echo-stream', name: 'EchoStream', href: '/work/echo-stream/' });
  for (const query of ['?project=javascript:alert(1)', '?project=unknown', '?project=echo-stream&project=unknown', '?project=https://other.example']) assert.equal(resolveCaseReference(query, catalog), null);
  const draft = appendCaseReference('Keep my existing requirements.', reference);
  assert(draft.startsWith('Keep my existing requirements.\n\n')); assert.equal(appendCaseReference(draft, reference), draft);
});

test('the client brief keeps every saved field and cannot be overwritten by the owner', () => {
  const h = state();
  const brief = { goal: 'Improve store publishing', requirements: 'Reusable collection template\nMetafield ordering',
    targetDate: '2027-03-15', budget: 'USD 2,000–3,000', referenceSlug: 'lily-charmed' };
  h.apply('saveBrief', { brief }, client);
  const saved = structuredClone(h.project);
  assert.deepEqual(h.project.brief, brief);
  assert.equal(h.project.history.at(-1).actor.id, client.id);
  assert.equal(h.project.history.at(-1).actor.role, 'client');
  assert.deepEqual(h.project.history.at(-1).snapshot, brief);
  assert.throws(() => h.apply('saveBrief', { brief: { goal: 'Owner replacement' } }), status(403));
  assert.deepEqual(h.project, saved);
  h.apply('saveBrief', { brief: { ...brief, requirements: 'Updated client requirements' } }, client);
  assert.equal(h.project.brief.requirements, 'Updated client requirements');
  assert.deepEqual(h.project.history[0].snapshot, brief);
});

test('scope publication and exact-revision client approval record immutable snapshots', () => {
  const h = state();
  h.apply('saveBrief', { brief: { goal: 'Improve publishing', referenceSlug: 'lily-charmed' } }, client);
  assert.equal(h.project.version, 1); assert.equal(h.project.brief.budget, '');
  assert.throws(() => h.apply('publishSummary', { summary }, client), status(403));
  h.apply('publishSummary', { summary }); const first = structuredClone(h.project.history.at(-1));
  assert.throws(() => h.apply('approveSummary', { summaryRevision: 1 }), status(403));
  h.apply('approveSummary', { summaryRevision: 1 }, client);
  assert.equal(h.project.summaryApproval.approvedBy.id, client.id);
  assert.throws(() => h.apply('saveBrief', { brief: { goal: 'Change approved requirement' } }, client), status(409));
  h.apply('publishSummary', { summary: { ...summary, title: 'New scope' } });
  assert.equal(h.project.summary.revision, 2); assert.equal(h.project.summaryApproval, null);
  assert.throws(() => h.apply('approveSummary', { summaryRevision: 1 }, client), status(409));
  assert.equal(first.snapshot.title, 'Storefront refresh');
  assert.equal(h.project.history[1].snapshot.title, 'Storefront refresh');
});

test('stale project writes fail without mutating the current record', () => {
  const h = state(), previous = h.project;
  h.apply('publishSummary', { summary }); const current = structuredClone(h.project);
  assert.throws(() => applyProjectOperation(h.project, { operation: 'saveBrief', expectedVersion: previous.version, brief: { goal: 'Old tab' } }, client, time), status(409));
  assert.deepEqual(h.project, current);
});

test('milestone reviews require a current ready-for-review revision and a client reviewer', () => {
  const h = state(); h.apply('addMilestone', { title: 'Theme template', description: 'Reusable editor controls', dueDate: '2027-01-15' });
  const id = h.project.milestones[0].id;
  assert.throws(() => h.apply('reviewMilestone', { milestoneId: id, revision: 1, decision: 'approved' }, client), status(409));
  assert.throws(() => h.apply('updateMilestone', { milestoneId: id, status: 'approved' }), status(400));
  h.apply('updateMilestone', { milestoneId: id, status: 'ready_for_review', reviewNote: 'Preview linked in chat.' });
  assert.equal(h.project.milestones[0].revision, 2);
  assert.throws(() => h.apply('reviewMilestone', { milestoneId: id, revision: 2, decision: 'approved' }), status(403));
  assert.throws(() => h.apply('reviewMilestone', { milestoneId: id, revision: 2, decision: 'changes_requested', note: '' }, client), status(400));
  h.apply('reviewMilestone', { milestoneId: id, revision: 2, decision: 'changes_requested', note: 'Please adjust the mobile spacing.' }, client);
  assert.equal(h.project.milestones[0].status, 'changes_requested');
  h.apply('updateMilestone', { milestoneId: id, status: 'ready_for_review', description: 'Revised mobile spacing.' });
  assert.equal(h.project.milestones[0].review, null);
  assert.throws(() => h.apply('reviewMilestone', { milestoneId: id, revision: 2, decision: 'approved' }, client), status(409));
  h.apply('reviewMilestone', { milestoneId: id, revision: 3, decision: 'approved' }, client);
  assert.equal(h.project.milestones[0].status, 'approved');
  h.apply('updateMilestone', { milestoneId: id, status: 'in_progress' });
  assert.equal(h.project.milestones[0].review, null); assert.equal(h.project.milestones[0].revision, 4);
});

test('project operations reject operators, unknown fields, invalid dates, references, and unbounded records', () => {
  const invalid = [
    { operation: 'saveBrief', expectedVersion: 0, brief: { goal: { $ne: null } } },
    { operation: 'saveBrief', expectedVersion: 0, brief: { role: 'owner' } },
    { operation: 'saveBrief', expectedVersion: 0, brief: { referenceSlug: 'https://evil.example' } },
    { operation: 'saveBrief', expectedVersion: 0, brief: { targetDate: '2027-02-30' } },
    { operation: 'publishSummary', expectedVersion: 0, summary: { ...summary, scope: 'x'.repeat(4001) } },
    { operation: 'addMilestone', expectedVersion: 0, title: 'Test', role: 'owner' },
    { operation: 'addMilestone', expectedVersion: -1, title: 'Test' },
    { operation: 'addMilestone', expectedVersion: { $ne: null }, title: 'Test' },
  ];
  for (const input of invalid) assert.throws(() => validateProjectOperation(input), status(400));
  const h = state(); for (let index = 0; index < MAX_PROJECT_MILESTONES; index++) h.apply('addMilestone', { title: 'Checkpoint ' + index });
  assert.throws(() => h.apply('addMilestone', { title: 'Excess' }), status(400));
});

test('meeting requests require client intent, bounded future time, and owner confirmation', () => {
  const h = state(), fields = { startAt: new Date(time + 3600000).toISOString(), timeZone: 'Asia/Karachi', durationMinutes: 30, note: 'Discuss the brief.' };
  assert.throws(() => h.apply('requestMeeting', fields), status(403));
  for (const invalid of [{ startAt: new Date(time + 1000).toISOString() }, { durationMinutes: 90 }, { timeZone: 'Fake/Zone' }, { startAt: 'not a date' }]) assert.throws(() => h.apply('requestMeeting', { ...fields, ...invalid }, client), status(400));
  h.apply('requestMeeting', fields, client); const id = h.project.meeting.id;
  assert.equal(h.project.meeting.status, 'requested');
  assert.throws(() => h.apply('confirmMeeting', { meetingId: id }, client), status(403));
  assert.throws(() => h.apply('requestMeeting', fields, client), status(409));
  h.apply('confirmMeeting', { meetingId: id }); assert.equal(h.project.meeting.status, 'confirmed');
  assert.throws(() => h.apply('confirmMeeting', { meetingId: id }), status(409));
  h.apply('cancelMeeting', { meetingId: id }, client); assert.equal(h.project.meeting.status, 'cancelled');
  h.apply('requestMeeting', fields, client); assert.notEqual(h.project.meeting.id, id);
});
test('completed and expired meetings allow another request while preserving the earlier activity record', () => {
  const h = state(), fields = { startAt: new Date(time + 3600000).toISOString(), timeZone: 'UTC', durationMinutes: 30, note: '' };
  h.apply('requestMeeting', fields, client); h.apply('confirmMeeting', { meetingId: h.project.meeting.id });
  const later = time + 2 * 60 * 60 * 1000;
  const result = applyProjectOperation(h.project, { operation: 'requestMeeting', expectedVersion: h.project.version, ...fields, startAt: new Date(later + 3600000).toISOString() }, client, later);
  assert.equal(result.project.meeting.status, 'requested'); assert.notEqual(result.project.meeting.id, h.project.meeting.id);
  assert.equal(result.project.history.find(event => event.type === 'confirmMeeting').snapshot.status, 'confirmed');
  const pending = state(); pending.apply('requestMeeting', fields, client);
  assert.equal(applyProjectOperation(pending.project, { operation: 'requestMeeting', expectedVersion: pending.project.version, ...fields, startAt: new Date(later + 3600000).toISOString() }, client, later).project.meeting.status, 'requested');
});
