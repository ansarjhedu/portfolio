import { createMeetingRequest } from './meeting-request-client.js';
import { shouldAcceptProjectSnapshot, projectFormValues } from './project-workspace-state.mjs';
import { createBriefDraftStore, compareBriefValues, briefDraftRecovery } from './project-brief-draft.mjs';
const labels = { planned: 'Planned', in_progress: 'In progress', ready_for_review: 'Ready for review', approved: 'Approved', changes_requested: 'Changes requested' };
const fieldLimits = { goal: 1000, requirements: 4000, budget: 120, referenceSlug: 80, title: 120, scope: 4000, deliverables: 4000, nextAction: 600, description: 2000, reviewNote: 2000, note: 2000 };

export function createProjectWorkspace({ app, api, getUser, getConversationId, onError = () => {} }) {
  const $ = selector => app.querySelector(selector);
  const launch = $('[data-project-open]'), pin = $('[data-project-pin]');
  const dialog = $('[data-project-dialog]'), content = $('[data-project-content]'), status = $('[data-project-status]');
  let project = null, identity = '', conversation = '', generation = 0, saving = false, loadTask = null, lastLoad = 0, tab = 'overview', conflict = false;
  const drafts = new Map();
  let draftStorage = null; try { draftStorage = globalThis.sessionStorage; } catch {}
  const briefDraftStore = createBriefDraftStore({ storage: draftStorage });
  let briefRecovered = false, briefCleanupFailed = false;
  const pinPreferences = new Map();
  let referenceLabel = '', pendingReference = null;
  const meetingContainer = document.createElement('section'); meetingContainer.className = 'project-section';
  const meetings = createMeetingRequest({ container: meetingContainer, getUser, getProject: () => project,
    onOperation: (operation, fields) => mutate(operation, fields, project.version), onError });
  function el(tag, className = '', text) { const item = document.createElement(tag); if (className) item.className = className; if (text !== undefined) item.textContent = text; return item; }
  function button(text, handler, primary = false) { const item = el('button', 'portal-button' + (primary ? ' portal-button-primary' : ''), text); item.type = 'button'; item.disabled = saving; item.addEventListener('click', handler); return item; }
  function stamp(value) { return value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : ''; }
  function actor(value) { return value?.role === 'owner' ? 'Ansar' : value?.name || 'Client'; }
  function empty(title, copy) { const box = el('div', 'project-empty'); box.append(el('h3', '', title), el('p', '', copy)); return box; }
  function current() { return Boolean(getUser() && getUser().id === identity && getConversationId() === conversation); }
  function setStatus(message = '', error = false) { status.textContent = message; status.dataset.error = String(error); }
  function field(form, name, label, { textarea = false, type = 'text', required = false, value = '', hint = '' } = {}) {
    const group = el('div', 'project-field'), input = el(textarea ? 'textarea' : 'input');
    input.name = name; input.id = 'project-' + form.dataset.formKey + '-' + name;
    if (textarea) input.rows = name === 'scope' || name === 'requirements' ? 4 : 3;
    else input.type = type;
    input.required = required; if (fieldLimits[name]) input.maxLength = fieldLimits[name];
    input.value = value || ''; const caption = el('label', '', label); caption.htmlFor = input.id;
    group.append(caption, input); if (hint) { const note = el('small', '', hint); note.id = input.id + '-hint'; input.setAttribute('aria-describedby', note.id); group.append(note); }
    form.append(group); return input;
  }
  function capture() {
    if (saving) return;
    for (const form of content.querySelectorAll('form[data-dirty="true"]')) {
      const key = form.dataset.formKey;
      if (key === 'brief' && (!current() || getUser()?.role !== 'client' || project?.summaryApproval)) continue;
      const draft = { values: projectFormValues(form.elements), version: Number(form.dataset.version) };
      if (key === 'brief' && compareBriefValues(draft.values, project.brief)) {
        form.dataset.dirty = 'false'; forgetBriefDraft(); continue;
      }
      drafts.set(key, draft);
      if (key === 'brief') persistBriefDraft(draft);
    }
  }
  function persistBriefDraft(draft = drafts.get('brief')) {
    if (!current() || getUser()?.role !== 'client' || !draft) return;
    const existing = briefDraftStore.load(getUser(), conversation);
    if (!existing || existing.version !== draft.version || !compareBriefValues(existing.values, draft.values)) briefDraftStore.save(getUser(), conversation, { values: draft.values, version: draft.version });
    updateDraftIndicator();
  }
  function forgetBriefDraft() {
    const removed = current() && getUser()?.role === 'client' ? briefDraftStore.remove(getUser(), conversation) : true;
    briefCleanupFailed = !removed;
    drafts.delete('brief'); briefRecovered = false;
    for (const entry of content.querySelectorAll('form[data-form-key="brief"]')) entry.dataset.dirty = 'false';
    if (!drafts.size) conflict = false;
    updateDraftIndicator();
    return removed;
  }
  function updateDraftIndicator() {
    const pending = current() && getUser()?.role === 'client' && Boolean(drafts.get('brief') || briefDraftStore.load(getUser(), conversation));
    launch.dataset.hasDraft = String(Boolean(pending));
    launch.setAttribute('aria-label', pending ? 'Open project details, private brief draft available' : 'Open project details');
    launch.title = pending ? 'Project details · Private brief draft available' : 'Project details';
  }
  function recoverBriefDraft() {
    if (!current() || getUser()?.role !== 'client') return;
    const inMemory = drafts.get('brief'); if (inMemory) persistBriefDraft(inMemory);
    const draft = briefDraftStore.load(getUser(), conversation);
    if (!draft) return;
    const recovery = briefDraftRecovery(draft, project.brief, project.version);
    if (!recovery.shouldRestore) { forgetBriefDraft(); return; }
    persistBriefDraft(draft);
    if (project.summaryApproval) {
      drafts.delete('brief'); briefRecovered = false;
      if (!drafts.size) conflict = false;
      return;
    }
    drafts.set('brief', { values: { ...draft.values }, version: draft.version });
    if (!inMemory) briefRecovered = true;
    if (recovery.needsReview) conflict = true;
  }
  function form(key) {
    const item = el('form', 'project-form'); item.dataset.formKey = key; item.dataset.version = String(project.version); item.dataset.dirty = 'false';
    const markDirty = () => {
      item.dataset.dirty = 'true'; capture();
      if (key === 'brief') { briefRecovered = false; updateBriefSaveNote(item); }
    };
    item.addEventListener('input', markDirty);
    item.addEventListener('change', markDirty);
    return item;
  }
  function restore(form) {
    if (form.dataset.formKey === 'brief' && project.summaryApproval) return;
    const draft = drafts.get(form.dataset.formKey); if (!draft) return;
    for (const [name, value] of Object.entries(draft.values)) { const input = form.elements.namedItem(name); if (input) input.value = value; }
    form.dataset.version = String(draft.version); form.dataset.dirty = 'true';
  }
  function submit(form, label, handler) {
    const save = el('button', 'portal-button portal-button-primary', label); save.type = 'submit'; save.disabled = saving; form.append(save);
    form.addEventListener('submit', event => { event.preventDefault(); if (form.reportValidity()) handler(Object.fromEntries(new FormData(form))); });
    restore(form); return form;
  }
  function hasPinDetails() {
    return Boolean(project?.summary || ['goal', 'requirements', 'budget', 'targetDate', 'referenceSlug'].some(key => project?.brief?.[key]?.trim()));
  }
  function pinPreferenceKey() {
    return 'ansar-project-pin-hidden:' + JSON.stringify([getUser()?.role, identity, conversation]);
  }
  function isPinHidden() {
    const key = pinPreferenceKey();
    if (!pinPreferences.has(key)) {
      let hidden = false;
      try { hidden = globalThis.sessionStorage?.getItem(key) === 'true'; } catch { /* Keep this conversation's choice in memory when storage is unavailable. */ }
      pinPreferences.set(key, hidden);
    }
    return pinPreferences.get(key);
  }
  function setPinHidden(hidden, moveFocus = false) {
    if (!current()) return;
    const key = pinPreferenceKey(); pinPreferences.set(key, hidden);
    try { globalThis.sessionStorage?.setItem(key, String(hidden)); } catch { /* The in-memory preference still applies during this visit. */ }
    renderPin();
    for (const toggle of content.querySelectorAll('[data-project-pin-toggle]')) toggle.textContent = hidden ? 'Show summary bar' : 'Hide summary bar';
    if (hidden && moveFocus) launch.focus();
  }
  function renderPin() {
    updateDraftIndicator();
    pin.replaceChildren(); pin.hidden = !current() || !hasPinDetails() || isPinHidden();
    if (pin.hidden) return;
    const copy = el('div', 'project-pin-copy');
    const reference = project.brief?.referenceSlug;
    const title = project.summary?.title || project.brief?.goal || (reference ? 'Project reference: ' + reference : 'Saved project brief');
    pin.setAttribute('aria-label', project.summary ? 'Project summary' : 'Project brief');
    copy.append(el('span', 'project-small-label', project.summary ? 'Project summary' : 'Project brief'), el('strong', '', title));
    const next = project.summary?.nextAction;
    if (next) copy.append(el('span', 'project-pin-next', 'Next: ' + next));
    const approved = project.summary && project.summaryApproval?.revision === project.summary.revision;
    const state = approved ? 'Scope approved' : project.summary ? (getUser()?.role === 'client' ? 'Awaiting your review' : 'Awaiting client review') : 'Brief saved';
    const stateLabel = el('span', 'project-state', state); stateLabel.dataset.state = approved ? 'approved' : project.summary ? 'ready_for_review' : 'planned';
    const open = button('View project', () => openDrawer('overview')); open.classList.add('project-pin-open');
    const hide = button('Hide', () => setPinHidden(true, true)); hide.classList.add('project-pin-hide'); hide.setAttribute('aria-label', 'Hide project summary');
    const actions = el('div', 'project-pin-actions'); actions.append(stateLabel, open, hide);
    pin.append(copy, actions);
  }
  function summaryCard() {
    if (!project.summary) return getUser()?.role === 'owner'
      ? empty('No project summary published', 'Review the client’s brief and conversation, then publish the scope, deliverables, and next action below.')
      : empty('A shared plan, when you need it.', 'Start with an optional brief. Ansar can turn the discussion into a pinned scope, deliverables, and next action.');
    const summary = project.summary, box = el('section', 'project-summary-card');
    box.append(el('span', 'project-small-label', 'Scope revision ' + summary.revision), el('h3', '', summary.title));
    for (const [label, text] of [['Scope', summary.scope], ['Deliverables', summary.deliverables], ['Next action', summary.nextAction]]) {
      if (!text) continue; const row = el('div', 'project-summary-block'); row.append(el('h4', '', label), el('p', '', text)); box.append(row);
    }
    box.append(el('p', 'project-meta', 'Published by ' + actor(summary.publishedBy) + ' · ' + stamp(summary.publishedAt)));
    if (project.summaryApproval?.revision === summary.revision) {
      box.append(el('p', 'project-approved', 'Approved by ' + actor(project.summaryApproval.approvedBy) + ' · ' + stamp(project.summaryApproval.approvedAt)));
    } else if (getUser()?.role === 'client') {
      box.append(button('Approve this scope', async () => {
        if (!await confirm('Approve scope revision ' + summary.revision + '?', 'This records your approval of the scope and deliverables shown here. Later scope revisions will need another review.', 'Approve scope')) return;
        await mutate('approveSummary', { summaryRevision: summary.revision }, project.version);
      }, true));
    } else box.append(el('p', 'project-meta', 'Waiting for the client to review this revision.'));
    return box;
  }
  function overview() {
    const wrap = el('div', 'project-section');
    if (getUser()?.role === 'owner') wrap.append(savedBriefCard(true));
    wrap.append(summaryCard());
    if (hasPinDetails()) {
      const preference = el('div', 'project-pin-preference');
      const toggle = button(isPinHidden() ? 'Show summary bar' : 'Hide summary bar', () => setPinHidden(!isPinHidden()));
      toggle.dataset.projectPinToggle = ''; preference.append(toggle); wrap.append(preference);
    }
    if (project.milestones.length) {
      const approved = project.milestones.filter(item => item.status === 'approved').length;
      const progress = el('div', 'project-progress'); progress.append(el('strong', '', approved + ' of ' + project.milestones.length + ' milestones approved'));
      const meter = el('progress'); meter.max = project.milestones.length; meter.value = approved; meter.setAttribute('aria-label', 'Approved milestones'); progress.append(meter, button('View milestones', () => selectTab('milestones'))); wrap.append(progress);
    }
    if (getUser()?.role === 'owner') {
      const edit = el('details', 'project-editor'); edit.open = !project.summary;
      edit.append(el('summary', '', project.summary ? 'Revise the project summary' : 'Publish a project summary'));
      const entry = form('summary');
      field(entry, 'title', 'Project title', { required: true, value: project.summary?.title });
      field(entry, 'scope', 'Scope', { textarea: true, required: true, value: project.summary?.scope });
      field(entry, 'deliverables', 'Deliverables', { textarea: true, required: true, value: project.summary?.deliverables, hint: 'Use a separate line for each deliverable.' });
      field(entry, 'nextAction', 'Next action (optional)', { textarea: true, value: project.summary?.nextAction });
      entry.append(el('p', 'project-meta', 'Publishing a revision clears any previous scope approval.'));
      submit(entry, project.summary ? 'Publish revised summary' : 'Publish summary', values => mutate('publishSummary', { summary: values }, Number(entry.dataset.version), 'summary'));
      edit.append(entry); wrap.append(edit);
    } else {
      const privateDraft = drafts.get('brief') || briefDraftStore.load(getUser(), conversation);
      if (privateDraft) wrap.append(el('p', 'project-brief-note', 'A private brief draft is waiting in this tab. Ansar sees only the brief you last saved.'));
      wrap.append(button(privateDraft ? 'Continue your private draft' : hasBriefValues() ? 'Review your brief' : 'Add an optional brief', () => selectTab('brief')));
    }
    wrap.append(el('p', 'project-footnote', 'These are working project records. Payment terms and any formal agreement are handled separately.'));
    return wrap;
  }
  function hasBriefValues() { return Object.values(project?.brief || {}).some(value => typeof value === 'string' && value.trim()); }
  function briefEvent() { return project.history.findLast(item => item.type === 'saveBrief'); }
  function briefFields(values) {
    const fields = el('dl', 'project-brief-fields');
    for (const [label, value] of [['Project goal', values.goal], ['Requirements and context', values.requirements], ['Target date', values.targetDate], ['Budget range', values.budget], ['Portfolio reference', values.referenceSlug]]) {
      const row = el('div'), description = el('dd', value ? 'project-preserve-lines' : 'project-not-provided', value || 'Not provided');
      row.append(el('dt', '', label), description); fields.append(row);
    }
    return fields;
  }
  function savedBriefCard(compact = false) {
    const card = el('section', 'project-summary-card project-client-brief');
    const saved = briefEvent(), values = project.brief;
    card.append(el('span', 'project-small-label', 'Shared by the client'), el('h3', '', 'Client brief'));
    if (saved) card.append(el('p', 'project-meta', 'Last saved by ' + actor(saved.actor) + ' · ' + stamp(saved.createdAt)));
    if (!hasBriefValues()) {
      card.append(el('p', 'project-description', (saved ? 'The client’s saved brief is empty.' : 'No brief has been shared yet.') + ' The client can add project details from the Brief tab in their workspace.'));
      return card;
    }
    if (!values.goal && !values.requirements) card.append(el('p', 'project-brief-note', 'No project description has been shared yet.' + (values.referenceSlug ? ' The client has shared a portfolio reference.' : ' Only optional details have been provided.')));
    if (compact) {
      if (values.goal) card.append(el('p', 'project-preserve-lines', values.goal.length > 240 ? values.goal.slice(0, 240) + '…' : values.goal));
      else if (values.requirements) card.append(el('p', 'project-preserve-lines', values.requirements.length > 240 ? values.requirements.slice(0, 240) + '…' : values.requirements));
      if (values.referenceSlug) card.append(el('p', 'project-meta', 'Portfolio reference: ' + values.referenceSlug));
      card.append(button('View client brief', () => selectTab('brief')));
      return card;
    }
    card.append(briefFields(values), el('p', 'project-footnote', 'This is the client’s saved brief. Use Overview to publish your proposed scope without changing their original requirements.'));
    return card;
  }
  function updateBriefSaveNote(entry, unsaved = entry.dataset.dirty === 'true') {
    const note = entry.querySelector('[data-brief-save-note]'); if (!note) return;
    note.dataset.unsaved = String(unsaved);
    const saved = briefEvent();
    const draft = drafts.get('brief'), stored = briefDraftStore.load(getUser(), conversation);
    const recoverable = draft && stored && draft.version === stored.version && compareBriefValues(draft.values, stored.values) && briefDraftStore.isPersistent(getUser(), conversation);
    const discard = entry.querySelector('[data-brief-discard]'); if (discard) discard.hidden = !draft && !stored;
    if (discard) discard.parentElement.hidden = !entry.querySelector('button[type="submit"]') && !draft && !stored;
    note.textContent = unsaved ? (briefRecovered ? 'Private draft restored. ' : '') + (recoverable
      ? 'Draft saved in this browser tab. Not shared with Ansar. Choose Save brief to share it.'
      : 'Unsaved changes. Keep this page open: browser draft recovery is unavailable. Choose Save brief to share your entries.')
      : briefCleanupFailed ? 'The shared version is shown, but an older browser draft could not be removed. Clear this site’s browser data on a shared device.'
      : saved ? 'Saved and visible to Ansar · ' + stamp(saved.createdAt) : 'Your changes are shared with Ansar only after you choose Save brief.';
  }
  async function discardBriefDraft() {
    const requestedUser = getUser()?.id, requestedConversation = conversation;
    if (!await confirm('Discard your private draft?', 'Your unsaved brief entries will be removed from this browser tab. The brief already shared with Ansar stays unchanged.', 'Discard draft')) return;
    if (!current() || getUser()?.id !== requestedUser || conversation !== requestedConversation) return;
    const removed = forgetBriefDraft(); render();
    setStatus(removed ? 'Private draft discarded. The shared brief is unchanged.' : 'The draft was cleared from this page, but browser storage cleanup could not be confirmed. Clear this site’s browser data on a shared device.', !removed);
  }
  function brief() {
    if (getUser()?.role === 'owner') return savedBriefCard();
    const wrap = el('section', 'project-section'); wrap.append(el('h3', '', 'A little context for the project'), el('p', 'project-description', 'Add only what you know. The conversation can start without a brief.'));
    const entry = form('brief'), locked = Boolean(project.summaryApproval);
    field(entry, 'goal', 'What would you like to achieve? (optional)', { textarea: true, value: project.brief.goal });
    field(entry, 'requirements', 'Requirements or useful context (optional)', { textarea: true, value: project.brief.requirements });
    field(entry, 'targetDate', 'Target date (optional)', { type: 'date', value: project.brief.targetDate });
    field(entry, 'budget', 'Budget range (optional)', { value: project.brief.budget, hint: 'Include a currency if you share a budget. You can also discuss this in chat.' });
    const reference = field(entry, 'referenceSlug', 'Portfolio reference (optional)', { value: project.brief.referenceSlug, hint: referenceLabel || 'A portfolio project that resembles what you have in mind.' });
    reference.readOnly = true;
    const saveNote = el('p', 'project-brief-note'); saveNote.dataset.briefSaveNote = ''; saveNote.setAttribute('role', 'status'); entry.append(saveNote);
    if (locked) { for (const input of entry.querySelectorAll('input, textarea')) input.disabled = true; entry.append(el('p', 'project-meta', 'The approved scope locks this brief. Ask Ansar to publish a revised scope before changing it.')); }
    else submit(entry, 'Save brief', values => mutate('saveBrief', { brief: values }, Number(entry.dataset.version), 'brief'));
    wrap.append(entry);
    const privateDraft = drafts.get('brief') || briefDraftStore.load(getUser(), conversation);
    const actions = el('div', 'project-draft-actions'), discard = button('Discard draft', discardBriefDraft); discard.dataset.briefDiscard = '';
    const save = entry.querySelector('button[type="submit"]'); if (save) actions.append(save);
    actions.append(discard); entry.append(actions); updateBriefSaveNote(entry);
    if (privateDraft) {
      if (locked) wrap.append(el('p', 'project-brief-note', 'An earlier private draft is kept in this tab. It cannot change the approved brief. Ask Ansar for a scope revision to resume editing, or discard the draft.'));
      if (conflict || locked) {
        const comparison = el('details', 'project-history-snapshot project-draft-comparison');
        comparison.append(el('summary', '', locked ? 'View your private draft' : 'Compare with the shared brief'), briefFields(locked ? privateDraft.values : project.brief)); wrap.append(comparison);
      }
    }
    return wrap;
  }
  function milestones() {
    const wrap = el('section', 'project-section'); wrap.append(el('h3', '', 'Milestones'), el('p', 'project-description', 'Follow the work, review a deliverable, and keep decisions attached to the right revision.'));
    if (!project.milestones.length) wrap.append(empty('No milestones yet', getUser()?.role === 'owner' ? 'Add a clear deliverable or checkpoint when the scope is ready.' : 'Agreed checkpoints will appear here after Ansar adds them.'));
    for (const item of project.milestones) {
      const card = el('article', 'project-milestone'), heading = el('div', 'project-milestone-heading');
      const state = el('span', 'project-state', labels[item.status] || item.status); state.dataset.state = item.status;
      heading.append(el('h4', '', item.title), state); card.append(heading);
      if (item.description) card.append(el('p', 'project-preserve-lines', item.description));
      card.append(el('p', 'project-meta', 'Revision ' + item.revision + (item.dueDate ? ' · Target ' + item.dueDate : '') + ' · Updated ' + stamp(item.updatedAt)));
      if (item.reviewNote) card.append(el('p', 'project-review-note', item.reviewNote));
      if (item.review) card.append(el('p', 'project-review-note', actor(item.review.reviewedBy) + ' · ' + stamp(item.review.reviewedAt) + (item.review.note ? '\n' + item.review.note : '')));
      if (getUser()?.role === 'owner') {
        const edit = el('details', 'project-editor'); edit.append(el('summary', '', item.status === 'approved' ? 'Reopen this milestone' : 'Update this milestone'));
        const entry = form('milestone-' + item.id), selectGroup = el('div', 'project-field'), select = el('select');
        select.name = 'status'; select.id = 'project-status-' + item.id;
        const caption = el('label', '', 'Progress'); caption.htmlFor = select.id;
        for (const value of ['planned', 'in_progress', 'ready_for_review']) { const option = el('option', '', labels[value]); option.value = value; select.append(option); }
        select.value = ['planned', 'in_progress', 'ready_for_review'].includes(item.status) ? item.status : 'in_progress'; selectGroup.append(caption, select); entry.append(selectGroup);
        field(entry, 'title', 'Milestone title', { required: true, value: item.title });
        field(entry, 'description', 'Deliverable or checkpoint', { textarea: true, value: item.description });
        field(entry, 'dueDate', 'Target date (optional)', { type: 'date', value: item.dueDate });
        field(entry, 'reviewNote', 'Update for the client (optional)', { textarea: true, value: item.reviewNote });
        entry.append(el('p', 'project-meta', 'Updating this milestone creates a new revision and clears any previous review.'));
        submit(entry, item.status === 'approved' ? 'Reopen milestone' : 'Save progress', values => mutate('updateMilestone', { milestoneId: item.id, ...values }, Number(entry.dataset.version), entry.dataset.formKey));
        edit.append(entry); card.append(edit);
      } else if (item.status === 'ready_for_review') {
        const entry = form('review-' + item.id), note = field(entry, 'note', 'Your review (optional for approval)', { textarea: true });
        const actions = el('div', 'project-actions');
        for (const [decision, label] of [['approved', 'Approve deliverable'], ['changes_requested', 'Request changes']]) actions.append(button(label, async () => {
          note.required = decision === 'changes_requested'; if (!entry.reportValidity()) return;
          if (!await confirm(label + '?', 'This records your review of “' + item.title + '”, revision ' + item.revision + '.', label)) return;
          await mutate('reviewMilestone', { milestoneId: item.id, revision: item.revision, decision, note: note.value }, Number(entry.dataset.version), entry.dataset.formKey);
        }, decision === 'approved'));
        entry.append(actions); restore(entry); card.append(entry);
      }
      wrap.append(card);
    }
    if (getUser()?.role === 'owner' && project.milestones.length < 20) {
      const edit = el('details', 'project-editor'); edit.append(el('summary', '', 'Add a milestone')); edit.open = !project.milestones.length;
      const entry = form('new-milestone'); field(entry, 'title', 'Deliverable or checkpoint', { required: true }); field(entry, 'description', 'What will be reviewed? (optional)', { textarea: true }); field(entry, 'dueDate', 'Target date (optional)', { type: 'date' });
      submit(entry, 'Add milestone', values => mutate('addMilestone', values, Number(entry.dataset.version), 'new-milestone')); edit.append(entry); wrap.append(edit);
    }
    return wrap;
  }
  function activity() {
    const wrap = el('section', 'project-section'); wrap.append(el('h3', '', 'Project activity'));
    if (!project.history.length) { wrap.append(empty('Decisions will be recorded here', 'Brief updates, published scope revisions, and milestone reviews receive a dated entry.')); return wrap; }
    const list = el('ol', 'project-history');
    for (const item of [...project.history].reverse()) {
      const entry = el('li'); entry.append(el('strong', '', actor(item.actor)), el('p', '', item.detail || item.type.replaceAll('_', ' ')), el('time', '', stamp(item.createdAt)));
      if (item.note) entry.append(el('p', 'project-review-note', item.note));
      if (item.snapshot) {
        const details = el('details', 'project-history-snapshot'); details.append(el('summary', '', 'View recorded details'));
        for (const [label, value] of [['Title', item.snapshot.title], ['Goal', item.snapshot.goal], ['Requirements', item.snapshot.requirements], ['Target date', item.snapshot.targetDate], ['Budget', item.snapshot.budget], ['Portfolio reference', item.snapshot.referenceSlug], ['Scope', item.snapshot.scope], ['Deliverables', item.snapshot.deliverables], ['Next action', item.snapshot.nextAction], ['Description', item.snapshot.description], ['Update', item.snapshot.reviewNote], ['Time', item.snapshot.startAt ? stamp(item.snapshot.startAt) + ' (your local time)' : ''], ['Requested zone', item.snapshot.timeZone], ['Meeting notes', item.snapshot.note]]) {
          if (value) { const row = el('div', 'project-summary-block'); row.append(el('h4', '', label), el('p', 'project-preserve-lines', value)); details.append(row); }
        }
        entry.append(details);
      }
      list.append(entry);
    }
    wrap.append(list); return wrap;
  }
  function render() {
    if (!current()) return;
    const scrollTop = content.scrollTop;
    capture(); renderPin(); content.replaceChildren();
    for (const control of app.querySelectorAll('[data-project-tab]')) { const active = control.dataset.projectTab === tab; control.setAttribute('aria-selected', String(active)); control.tabIndex = active ? 0 : -1; }
    $('[data-project-conflict]').hidden = !conflict;
    if (!project) { content.append(empty('Loading project details…', 'Your private project workspace will appear here.')); return; }
    content.setAttribute('aria-labelledby', 'project-tab-' + tab);
    if (tab === 'meeting') { meetings.render(project); content.append(meetingContainer); }
    else content.append(({ overview, brief, milestones, activity })[tab]());
    if (saving) for (const control of content.querySelectorAll('button,input,textarea,select')) control.disabled = true;
    content.scrollTop = scrollTop;
  }
  function selectTab(value) { if (!['overview', 'brief', 'milestones', 'meeting', 'activity'].includes(value)) return; capture(); tab = value; render(); content.scrollTop = 0; }
  async function confirm(title, message, label) {
    const prompt = el('dialog', 'portal-account-dialog project-confirm'); prompt.dataset.projectConfirmation = '';
    const heading = el('h2', '', title); heading.id = 'project-confirm-' + crypto.randomUUID(); prompt.setAttribute('aria-labelledby', heading.id);
    const actions = el('div', 'project-actions'), cancel = button('Cancel', () => prompt.close()), approve = button(label, () => prompt.close('confirmed'), true);
    actions.append(cancel, approve); prompt.append(heading, el('p', '', message), actions); app.append(prompt);
    return new Promise(resolve => { prompt.addEventListener('close', () => { const confirmed = prompt.returnValue === 'confirmed'; prompt.remove(); resolve(confirmed); }, { once: true }); prompt.showModal(); cancel.focus(); });
  }
  async function mutate(operation, payload, expectedVersion, formKey) {
    if (!current() || saving) return false;
    if (conflict) { setStatus('Review the updated details, then choose whether to keep your entries or use the saved values.', true); return false; }
    const token = generation, selected = conversation; capture(); saving = true; render(); setStatus('Saving project details…');
    try {
      const result = await api('/conversations/' + selected + '/project', { method: 'POST', body: { operation, expectedVersion, ...payload } });
      if (token !== generation || !current()) return;
      project = result.project; if (formKey) drafts.delete(formKey);
      for (const entry of content.querySelectorAll('form')) if (entry.dataset.formKey === formKey) entry.dataset.dirty = 'false';
      const briefRemoved = operation !== 'saveBrief' || forgetBriefDraft();
      for (const draft of drafts.values()) draft.version = project.version;
      for (const entry of content.querySelectorAll('form[data-dirty="true"]')) entry.dataset.version = String(project.version);
      persistBriefDraft();
      setStatus(!briefRemoved ? 'Brief saved and shared with Ansar. Browser draft cleanup could not be confirmed; clear this site’s browser data on a shared device.' : operation === 'saveBrief' ? 'Brief saved and shared with Ansar.' : operation === 'approveSummary' || operation === 'reviewMilestone' ? 'Your review has been recorded.' : 'Project details saved.', !briefRemoved); lastLoad = Date.now();
      return true;
    } catch (error) {
      if (token !== generation || !current()) return;
      if (error.status === 409) { conflict = true; setStatus('The project changed while you were editing. Your entries are preserved. Review the current version before continuing.', true); await load({ force: true }); }
      else { setStatus(error.message || 'The project could not be saved. Your entries are preserved.', true); onError(error); }
      return false;
    } finally { if (token === generation) { saving = false; render(); } }
  }
  async function load({ force = false } = {}) {
    const person = getUser(), selected = getConversationId();
    if (!person || !selected) { reset(); return; }
    if (conversation !== selected || identity !== person.id) { reset(); conversation = selected; identity = person.id; launch.hidden = false; launch.disabled = false; }
    const token = generation;
    if (loadTask) {
      await loadTask.promise;
      // An explicit open or refresh must not reuse a poll that started before
      // the client's latest submission. Keep it tied to the same participant.
      if (force && token === generation && current()) return load({ force: true });
      return;
    }
    if ((saving && !conflict) || (!force && Date.now() - lastLoad < 15000)) return;
    const task = { promise: null }; loadTask = task;
    task.promise = (async () => {
      try {
        const result = await api('/conversations/' + selected + '/project');
        if (token !== generation || !current()) return;
        if (!shouldAcceptProjectSnapshot(project, result.project, saving, conflict)) return;
        if (project?.version === result.project.version) { lastLoad = Date.now(); renderPin(); return; }
        capture(); if (project && project.version !== result.project.version && drafts.size) conflict = true;
        project = result.project; lastLoad = Date.now();
        if (pendingReference && !project.summaryApproval) {
          const draft = drafts.get('brief') || { values: { ...project.brief }, version: project.version };
          draft.values.referenceSlug = pendingReference.slug; referenceLabel = pendingReference.label || pendingReference.slug; drafts.set('brief', draft); pendingReference = null;
        }
        recoverBriefDraft();
        render();
      } catch (error) { if (token === generation && current()) { setStatus(error.message || 'Project details could not be loaded.', true); onError(error); } }
      finally { if (loadTask === task) loadTask = null; }
    })();
    await task.promise;
  }
  async function openDrawer(value) {
    const requestedUser = getUser()?.id, requestedConversation = getConversationId();
    if (!requestedUser || !requestedConversation) return;
    if (value) tab = value;
    await load({ force: true });
    if (!current() || getUser()?.id !== requestedUser || getConversationId() !== requestedConversation) return;
    render(); content.scrollTop = 0; if (!dialog.open) dialog.showModal(); $('[data-project-close]').focus();
  }
  function close() { capture(); if (dialog.open) dialog.close(); }
  function reset() {
    capture();
    generation++; project = null; conversation = ''; identity = ''; lastLoad = 0; loadTask = null; saving = false; conflict = false; tab = 'overview'; drafts.clear(); referenceLabel = ''; pendingReference = null; meetings.reset();
    briefRecovered = false; briefCleanupFailed = false; updateDraftIndicator();
    for (const prompt of app.querySelectorAll('[data-project-confirmation]')) prompt.close();
    if (dialog.open) dialog.close(); pin.replaceChildren(); pin.hidden = true; launch.hidden = true; launch.disabled = true; content.replaceChildren(); setStatus(''); $('[data-project-conflict]').hidden = true;
  }
  launch.addEventListener('click', () => openDrawer()); $('[data-project-close]').addEventListener('click', close);
  $('[data-project-refresh]').addEventListener('click', () => load({ force: true }));
  $('[data-project-use-saved]').addEventListener('click', () => { const removed = forgetBriefDraft(); drafts.clear(); for (const form of content.querySelectorAll('form')) form.dataset.dirty = 'false'; conflict = false; render(); setStatus(removed ? 'Showing the latest saved details.' : 'Showing the shared brief. Browser draft cleanup could not be confirmed; clear this site’s browser data on a shared device.', !removed); });
  $('[data-project-keep-edits]').addEventListener('click', () => { capture(); for (const draft of drafts.values()) draft.version = project.version; for (const entry of content.querySelectorAll('form[data-dirty="true"]')) entry.dataset.version = String(project.version); persistBriefDraft(); conflict = false; render(); setStatus('Your entries are retained on the latest version. Review them before saving.'); });
  for (const control of app.querySelectorAll('[data-project-tab]')) {
    control.addEventListener('click', () => selectTab(control.dataset.projectTab));
    control.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return; event.preventDefault();
      const controls = [...app.querySelectorAll('[data-project-tab]')], index = controls.indexOf(control), next = event.key === 'Home' ? 0 : event.key === 'End' ? controls.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + controls.length) % controls.length;
      controls[next].click(); controls[next].focus();
    });
  }
  dialog.addEventListener('cancel', capture); dialog.addEventListener('close', () => { if (current() && !launch.hidden) launch.focus(); });
  window.addEventListener('pagehide', capture);
  return { open: openDrawer, close, load, reset,
    clearPrivateDrafts() {
      const person = getUser(); if (person?.role !== 'client') return true;
      capture();
      for (const entry of content.querySelectorAll('form[data-form-key="brief"]')) entry.dataset.dirty = 'false';
      drafts.delete('brief'); briefRecovered = false; const cleared = briefDraftStore.clearUser(person); updateDraftIndicator(); return cleared;
    },
    async setReference(slug, label) {
      if (!getUser() || !getConversationId() || getUser().role !== 'client') return;
      const requestedUser = getUser().id, requestedConversation = getConversationId();
      const ref = { slug, label };
      await load({ force: true }); if (!current() || !project || getUser()?.id !== requestedUser || getConversationId() !== requestedConversation) return;
      if (project.summaryApproval) { await openDrawer('overview'); setStatus('The approved brief is locked. Discuss this reference in chat, or ask Ansar to revise the scope.'); return; }
      const existing = drafts.get('brief') || { values: { ...project.brief }, version: project.version };
      if (existing.values.referenceSlug && existing.values.referenceSlug !== ref.slug && !await confirm('Change the portfolio reference?', 'Your other brief entries will be kept. The new reference is saved only when you choose Save brief.', 'Use this reference')) return;
      if (!current() || getUser()?.id !== requestedUser || getConversationId() !== requestedConversation) return;
      existing.values.referenceSlug = ref.slug; drafts.set('brief', existing); referenceLabel = label || slug;
      const input = content.querySelector('form[data-form-key="brief"] [name="referenceSlug"]'); if (input) input.value = ref.slug;
      briefRecovered = false; persistBriefDraft(existing);
      await openDrawer('brief'); setStatus('Reference added to your unsaved brief. Choose Save brief when you are ready.');
    },
  };
}
