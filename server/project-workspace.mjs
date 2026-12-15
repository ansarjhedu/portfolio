import { randomUUID } from 'node:crypto';
import { PortalError, exactObject, plainText, uuidPattern } from './portal-security.mjs';
import { isKnownProjectReference } from './project-reference.mjs';

export const MAX_PROJECT_MILESTONES = 20;
export const PROJECT_HISTORY_LIMIT = 100;
const roles = ['owner', 'client'];
const ownerStatuses = ['planned', 'in_progress', 'ready_for_review'];
const text = (value, max, min = 0) => plainText(value === undefined ? '' : value, { min, max });
function integer(value, minimum = 0) {
  if (!Number.isSafeInteger(value) || value < minimum) throw new PortalError(400, 'Choose a valid project revision.');
  return value;
}
function date(value) {
  const output = text(value, 10);
  if (!output) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(output) || !Number.isFinite(+new Date(output + 'T00:00:00.000Z'))
    || new Date(output + 'T00:00:00.000Z').toISOString().slice(0, 10) !== output) {
    throw new PortalError(400, 'Use a real calendar date in YYYY-MM-DD format.');
  }
  return output;
}
function reference(value) {
  const slug = text(value, 80);
  if (slug && (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !isKnownProjectReference(slug))) {
    throw new PortalError(400, 'Choose a project reference from the portfolio.');
  }
  return slug;
}
function milestoneId(value) {
  if (typeof value !== 'string' || !uuidPattern.test(value)) throw new PortalError(400, 'Choose a valid milestone.');
  return value;
}
function meetingId(value) {
  if (typeof value !== 'string' || !uuidPattern.test(value)) throw new PortalError(400, 'Choose a valid meeting.');
  return value;
}
function meetingInstant(value) {
  if (typeof value !== 'string' || !Number.isFinite(+new Date(value)) || new Date(value).toISOString() !== value) {
    throw new PortalError(400, 'Choose a valid meeting time.');
  }
  return value;
}
function meetingTimeZone(value) {
  const timeZone = text(value, 80, 1);
  try { new Intl.DateTimeFormat('en', { timeZone }).format(); }
  catch { throw new PortalError(400, 'Choose a supported time zone.'); }
  return timeZone;
}
export function validateProjectOperation(input) {
  if (!input || typeof input.operation !== 'string') throw new PortalError(400, 'Choose a project action.');
  const common = ['operation', 'expectedVersion'];
  const expectedVersion = integer(input.expectedVersion);
  switch (input.operation) {
    case 'saveBrief': {
      exactObject(input, [...common, 'brief']);
      const brief = exactObject(input.brief, ['goal', 'requirements', 'targetDate', 'budget', 'referenceSlug']);
      return { operation: input.operation, expectedVersion, brief: {
        goal: text(brief.goal, 1000), requirements: text(brief.requirements, 4000), targetDate: date(brief.targetDate),
        budget: text(brief.budget, 120), referenceSlug: reference(brief.referenceSlug),
      } };
    }
    case 'publishSummary': {
      exactObject(input, [...common, 'summary']);
      const summary = exactObject(input.summary, ['title', 'scope', 'deliverables', 'nextAction']);
      return { operation: input.operation, expectedVersion, summary: {
        title: text(summary.title, 120, 1), scope: text(summary.scope, 4000, 1),
        deliverables: text(summary.deliverables, 4000, 1), nextAction: text(summary.nextAction, 600),
      } };
    }
    case 'approveSummary':
      exactObject(input, [...common, 'summaryRevision']);
      return { operation: input.operation, expectedVersion, summaryRevision: integer(input.summaryRevision, 1) };
    case 'addMilestone':
      exactObject(input, [...common, 'title', 'description', 'dueDate']);
      return { operation: input.operation, expectedVersion, title: text(input.title, 120, 1),
        description: text(input.description, 2000), dueDate: date(input.dueDate) };
    case 'updateMilestone': {
      exactObject(input, [...common, 'milestoneId', 'status', 'reviewNote', 'title', 'description', 'dueDate']);
      if (!ownerStatuses.includes(input.status)) throw new PortalError(400, 'Choose planned, in progress, or ready for review.');
      return { operation: input.operation, expectedVersion, milestoneId: milestoneId(input.milestoneId), status: input.status,
        reviewNote: text(input.reviewNote, 2000), ...(input.title !== undefined ? { title: text(input.title, 120, 1) } : {}),
        ...(input.description !== undefined ? { description: text(input.description, 2000) } : {}),
        ...(input.dueDate !== undefined ? { dueDate: date(input.dueDate) } : {}) };
    }
    case 'reviewMilestone':
      exactObject(input, [...common, 'milestoneId', 'revision', 'decision', 'note']);
      if (!['approved', 'changes_requested'].includes(input.decision)) throw new PortalError(400, 'Approve the milestone or request changes.');
      return { operation: input.operation, expectedVersion, milestoneId: milestoneId(input.milestoneId), revision: integer(input.revision, 1),
        decision: input.decision, note: text(input.note, 2000, input.decision === 'changes_requested' ? 1 : 0) };
    case 'requestMeeting':
      exactObject(input, [...common, 'startAt', 'timeZone', 'durationMinutes', 'note']);
      if (![15, 30, 45, 60].includes(input.durationMinutes)) throw new PortalError(400, 'Choose a 15, 30, 45, or 60 minute meeting.');
      return { operation: input.operation, expectedVersion, startAt: meetingInstant(input.startAt), timeZone: meetingTimeZone(input.timeZone),
        durationMinutes: input.durationMinutes, note: text(input.note, 1000) };
    case 'confirmMeeting':
    case 'cancelMeeting':
      exactObject(input, [...common, 'meetingId']);
      return { operation: input.operation, expectedVersion, meetingId: meetingId(input.meetingId) };
    default: throw new PortalError(400, 'Choose a supported project action.');
  }
}

export function emptyProjectWorkspace(conversationId) {
  return { conversationId, version: 0, brief: { goal: '', requirements: '', targetDate: '', budget: '', referenceSlug: '' },
    summary: null, summaryApproval: null, milestones: [], meeting: null, history: [], updatedAt: null };
}
const actorDescriptor = user => ({ id: user.id, name: user.role === 'owner' ? 'Muhammad Ansar' : user.name || 'Client', role: user.role });
function requireRole(user, role) {
  if (user.role !== role) throw new PortalError(403, role === 'owner' ? 'Only Ansar can make this project change.' : 'Only the client can approve or review this work.');
}

// Pure transition logic shared by persistence and isolated state-machine tests.
// Every mutation is tied to the exact version visible to the participant.
export function applyProjectOperation(current, input, user, now, makeId = randomUUID) {
  const operation = validateProjectOperation(input);
  if (!user || !roles.includes(user.role)) throw new PortalError(403, 'This project is private.');
  if (operation.expectedVersion !== current.version) throw new PortalError(409, 'The project has changed. Reload the latest version before saving.');
  const project = structuredClone(current), actor = actorDescriptor(user), createdAt = new Date(now);
  const event = { id: makeId(), type: operation.operation, actor, createdAt, detail: '' };
  switch (operation.operation) {
    case 'saveBrief':
      if (user.role !== 'client') throw new PortalError(403, 'Only the client can update their brief. Publish a project summary to define the agreed scope.');
      if (project.summaryApproval) throw new PortalError(409, 'The brief is linked to an approved scope. Ask Ansar to publish a revised scope before editing it.');
      project.brief = operation.brief; event.detail = 'Updated the project brief.'; event.snapshot = structuredClone(project.brief); break;
    case 'publishSummary': {
      requireRole(user, 'owner');
      const revision = (project.summary?.revision || 0) + 1;
      project.summary = { ...operation.summary, revision, publishedAt: createdAt, publishedBy: actor };
      project.summaryApproval = null;
      event.detail = 'Published scope revision ' + revision + '.';
      // The immutable event retains the text reviewed at this revision.
      event.snapshot = structuredClone(project.summary); break;
    }
    case 'approveSummary':
      requireRole(user, 'client');
      if (!project.summary || project.summary.revision !== operation.summaryRevision) throw new PortalError(409, 'This scope revision is no longer current. Review the latest scope.');
      if (project.summaryApproval?.revision === operation.summaryRevision) throw new PortalError(409, 'This scope revision has already been approved.');
      project.summaryApproval = { revision: operation.summaryRevision, approvedAt: createdAt, approvedBy: actor };
      event.detail = 'Approved scope revision ' + operation.summaryRevision + '.'; break;
    case 'addMilestone':
      requireRole(user, 'owner');
      if (project.milestones.length >= MAX_PROJECT_MILESTONES) throw new PortalError(400, 'A project can contain up to 20 milestones.');
      project.milestones.push({ id: makeId(), title: operation.title, description: operation.description, dueDate: operation.dueDate,
        status: 'planned', revision: 1, reviewNote: '', review: null, updatedAt: createdAt });
      event.milestoneId = project.milestones.at(-1).id;
      event.detail = 'Added milestone: ' + operation.title; break;
    case 'updateMilestone': {
      requireRole(user, 'owner');
      const milestone = project.milestones.find(item => item.id === operation.milestoneId);
      if (!milestone) throw new PortalError(404, 'This milestone could not be found.');
      for (const key of ['title', 'description', 'dueDate']) if (operation[key] !== undefined) milestone[key] = operation[key];
      milestone.status = operation.status; milestone.reviewNote = operation.reviewNote;
      milestone.revision += 1; milestone.review = null; milestone.updatedAt = createdAt;
      event.milestoneId = milestone.id; event.revision = milestone.revision;
      event.detail = milestone.title + ': ' + operation.status.replaceAll('_', ' ') + ' (revision ' + milestone.revision + ').';
      event.snapshot = structuredClone(milestone); break;
    }
    case 'reviewMilestone': {
      requireRole(user, 'client');
      const milestone = project.milestones.find(item => item.id === operation.milestoneId);
      if (!milestone) throw new PortalError(404, 'This milestone could not be found.');
      if (milestone.status !== 'ready_for_review' || milestone.revision !== operation.revision) throw new PortalError(409, 'This milestone revision is not awaiting review. Reload the current project.');
      milestone.status = operation.decision; milestone.review = { decision: operation.decision, note: operation.note,
        reviewedAt: createdAt, reviewedBy: actor };
      milestone.updatedAt = createdAt; event.milestoneId = milestone.id; event.revision = milestone.revision;
      event.detail = milestone.title + ': ' + operation.decision.replaceAll('_', ' ') + ' (revision ' + milestone.revision + ').';
      event.note = operation.note; break;
    }
    case 'requestMeeting': {
      requireRole(user, 'client');
      const starts = +new Date(operation.startAt);
      if (starts < now + 10 * 60 * 1000 || starts > now + 180 * 24 * 60 * 60 * 1000) throw new PortalError(400, 'Request a meeting between 10 minutes and 180 days from now.');
      const previousStart = +new Date(project.meeting?.startAt || 0);
      const previousEnd = previousStart + (project.meeting?.durationMinutes || 0) * 60000;
      if ((project.meeting?.status === 'requested' && previousStart > now)
        || (project.meeting?.status === 'confirmed' && previousEnd > now)) throw new PortalError(409, 'Cancel the current meeting before requesting another time.');
      project.meeting = { id: makeId(), startAt: operation.startAt, timeZone: operation.timeZone, durationMinutes: operation.durationMinutes,
        note: operation.note, status: 'requested', requestedBy: actor, requestedAt: createdAt, updatedAt: createdAt };
      event.detail = 'Requested a ' + operation.durationMinutes + ' minute meeting.'; event.snapshot = structuredClone(project.meeting); break;
    }
    case 'confirmMeeting': {
      requireRole(user, 'owner');
      if (!project.meeting || project.meeting.id !== operation.meetingId) throw new PortalError(404, 'This meeting could not be found.');
      if (project.meeting.status !== 'requested' || +new Date(project.meeting.startAt) <= now) throw new PortalError(409, 'This meeting is no longer awaiting confirmation. Request another time if needed.');
      Object.assign(project.meeting, { status: 'confirmed', confirmedBy: actor, confirmedAt: createdAt, updatedAt: createdAt });
      event.detail = 'Confirmed the requested meeting.'; event.snapshot = structuredClone(project.meeting); break;
    }
    case 'cancelMeeting': {
      if (!project.meeting || project.meeting.id !== operation.meetingId) throw new PortalError(404, 'This meeting could not be found.');
      if (project.meeting.status === 'cancelled') throw new PortalError(409, 'This meeting has already been cancelled.');
      Object.assign(project.meeting, { status: 'cancelled', cancelledBy: actor, updatedAt: createdAt });
      event.detail = 'Cancelled the meeting.'; event.snapshot = structuredClone(project.meeting); break;
    }
  }
  project.version += 1; project.updatedAt = createdAt;
  event.version = project.version;
  project.history = [...(current.history || []), event].slice(-PROJECT_HISTORY_LIMIT);
  return { project, event };
}

export function createProjectWorkspaceStore({ connect, ownerEmail, validUser, safeUser }) {
  async function authorize(db, conversationId, user, session) {
    const options = session ? { session } : {};
    const record = safeUser(await db.collection('portal_users').findOne({ _id: user?.id }, options));
    if (!validUser(record) || record.role !== user.role || record.authVersion !== (user.authVersion || 0)
      || (record.role === 'owner' && record.email !== ownerEmail())) throw new PortalError(401, 'Sign in again to continue.');
    const conversation = await db.collection('portal_conversations').findOne({ _id: conversationId }, options);
    if (!conversation || (record.role !== 'owner' && conversation.clientId !== record.id)) throw new PortalError(404, 'This conversation could not be found.');
    return record;
  }
  async function history(db, conversationId, session) {
    const values = await db.collection('portal_project_events').find({ conversationId }, session ? { session } : {})
      .sort({ version: -1 }).limit(PROJECT_HISTORY_LIMIT).toArray();
    return values.reverse().map(({ _id, conversationId: _conversationId, notificationPending: _pending, ...value }) => ({ id: _id, ...value }));
  }
  const descriptor = (value, conversationId, events) => value
    ? { conversationId, version: value.version, brief: value.brief, summary: value.summary, summaryApproval: value.summaryApproval,
      milestones: value.milestones, meeting: value.meeting || null, updatedAt: value.updatedAt, history: events }
    : emptyProjectWorkspace(conversationId);
  return {
    async getProjectWorkspace(conversationId, user) {
      const { db, client } = await connect(), session = client.startSession();
      try {
        return await session.withTransaction(async () => {
          await authorize(db, conversationId, user, session);
          const value = await db.collection('portal_projects').findOne({ _id: conversationId }, { session });
          return descriptor(value, conversationId, value ? await history(db, conversationId, session) : []);
        }, { readConcern: { level: 'snapshot' } });
      } finally { await session.endSession(); }
    },
    async updateProjectWorkspace(conversationId, user, input, now) {
      // Validate the same input before opening a transaction and inside the
      // transition. Untrusted fields never become query keys or operators.
      validateProjectOperation(input);
      const { db, client } = await connect(), session = client.startSession();
      let output;
      try {
        await session.withTransaction(async () => {
          const actor = await authorize(db, conversationId, user, session);
          const stored = await db.collection('portal_projects').findOne({ _id: conversationId }, { session });
          const existing = descriptor(stored, conversationId, stored ? await history(db, conversationId, session) : []);
          const { project, event } = applyProjectOperation(existing, input, actor, now);
          if (input.operation === 'confirmMeeting' || input.operation === 'cancelMeeting') {
            // Serialize confirmed-calendar changes across conversations. Request
            // times remain suggestions; only confirmation reserves a time.
            await db.collection('portal_settings').updateOne({ _id: 'meeting-calendar' }, { $inc: { version: 1 } }, { session, upsert: true });
            if (input.operation === 'confirmMeeting') {
              const start = new Date(project.meeting.startAt), end = new Date(+start + project.meeting.durationMinutes * 60 * 1000);
              const overlap = await db.collection('portal_projects').findOne({ _id: { $ne: conversationId }, 'meeting.status': 'confirmed',
                $expr: { $and: [
                  { $lt: [{ $toDate: '$meeting.startAt' }, end] },
                  { $gt: [{ $add: [{ $toDate: '$meeting.startAt' }, { $multiply: ['$meeting.durationMinutes', 60000] }] }, start] },
                ] } }, { session, projection: { _id: 1 } });
              if (overlap) throw new PortalError(409, 'This time overlaps another confirmed meeting. Discuss another time before confirming.');
            }
          }
          const { history: _history, conversationId: _conversationId, ...record } = project;
          if (stored) {
            const result = await db.collection('portal_projects').replaceOne({ _id: conversationId, version: input.expectedVersion }, { _id: conversationId, ...record }, { session });
            if (!result.modifiedCount) throw new PortalError(409, 'The project has changed. Reload the latest version before saving.');
          } else {
            await db.collection('portal_projects').insertOne({ _id: conversationId, ...record }, { session });
          }
          const { id, ...eventRecord } = event;
          await db.collection('portal_project_events').insertOne({ _id: id, conversationId, ...eventRecord, notificationPending: true }, { session });
          output = project;
        }, { writeConcern: { w: 'majority' } });
        return output;
      } catch (error) {
        if (error.code === 11000) throw new PortalError(409, 'The project has changed. Reload the latest version before saving.');
        throw error;
      } finally { await session.endSession(); }
    },
  };
}
