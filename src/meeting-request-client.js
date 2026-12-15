import { wallTimeToInstant, meetingTimeLabel, meetingCalendar } from './meeting-time.mjs';

export function createMeetingRequest({ container, getUser, getProject, onOperation, onError = () => {} }) {
  let draft = null, identity = '', busy = false;
  const viewerZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const el = (tag, className = '', text) => { const node = document.createElement(tag); node.className = className; if (text !== undefined) node.textContent = text; return node; };
  function button(label, action, primary = false) {
    const node = el('button', 'portal-button' + (primary ? ' portal-button-primary' : ''), label); node.type = 'button'; node.disabled = busy;
    node.addEventListener('click', action); return node;
  }
  function capture() {
    const form = container.querySelector('form');
    if (form) draft = Object.fromEntries([...form.elements].filter(field => field.name).map(field => [field.name, field.value]));
  }
  async function act(operation, fields, status) {
    if (busy) return;
    capture(); busy = true;
    for (const control of container.querySelectorAll('button,input,textarea,select')) control.disabled = true;
    try {
      const saved = await onOperation(operation, fields);
      if (saved !== false && operation === 'requestMeeting') draft = null;
    } catch (error) { status.textContent = error.message || 'The meeting could not be updated.'; onError(error); }
    finally { busy = false; if (getProject()) render(getProject()); }
  }
  function render(project) {
    const person = getUser(); if (!person || !project) { reset(); return; }
    const scope = person.id + ':' + project.conversationId;
    if (scope !== identity) { identity = scope; draft = null; } else capture();
    container.replaceChildren();
    const heading = el('div', 'project-section'); heading.append(el('h3', '', 'Meet to discuss the project'),
      el('p', 'project-description', 'Request an interview or discovery call on any day. Ansar confirms the time here; requesting a time does not reserve it automatically.'));
    container.append(heading);
    const status = el('p', 'project-form-status'); status.setAttribute('role', 'status');
    const meeting = project.meeting;
    if (meeting) {
      const starts = +new Date(meeting.startAt), ends = starts + meeting.durationMinutes * 60000;
      const active = meeting.status === 'requested' ? starts > Date.now() : meeting.status === 'confirmed' && ends > Date.now();
      const displayStatus = meeting.status === 'requested' ? active ? 'Awaiting confirmation' : 'Request expired'
        : meeting.status === 'confirmed' ? active ? 'Confirmed' : 'Completed' : 'Cancelled';
      const card = el('article', 'project-meeting-card');
      card.append(el('span', 'project-state', displayStatus));
      card.append(el('h4', '', meetingTimeLabel(meeting.startAt, viewerZone)), el('p', 'project-meta', 'Your time zone: ' + viewerZone + ' · ' + meeting.durationMinutes + ' minutes'));
      if (meeting.timeZone !== viewerZone) card.append(el('p', 'project-meta', 'Requested as ' + meetingTimeLabel(meeting.startAt, meeting.timeZone) + ' · ' + meeting.timeZone));
      if (meeting.note) card.append(el('p', 'project-preserve-lines', meeting.note));
      const actions = el('div', 'project-actions');
      if (meeting.status === 'requested' && active && person.role === 'owner') actions.append(button('Confirm this time', () => act('confirmMeeting', { meetingId: meeting.id }, status), true));
      if (active) actions.append(button('Cancel meeting', () => {
        const confirm = el('div', 'project-inline-confirm'); confirm.append(el('p', '', 'Cancel this meeting? The cancellation will be recorded in project activity.'),
          button('Keep meeting', () => confirm.remove()), button('Confirm cancellation', () => act('cancelMeeting', { meetingId: meeting.id }, status))); card.append(confirm);
      }));
      if (meeting.status === 'confirmed') actions.append(button('Download calendar event', () => {
        try {
          const url = URL.createObjectURL(new Blob([meetingCalendar(meeting)], { type: 'text/calendar;charset=utf-8' }));
          const link = el('a'); link.href = url; link.download = 'project-meeting.ics'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (error) { status.textContent = error.message; }
      }));
      card.append(actions); heading.append(card);
      if (active) { heading.append(el('p', 'project-footnote', 'Agree on a meeting link or calling method in chat. Downloading the event does not create a video room.')); container.append(status); return; }
    }
    if (person.role !== 'client') { heading.append(el('p', 'project-meta', 'The client can propose a time here. Discuss another time in chat if needed.')); container.append(status); return; }
    const form = el('form', 'project-form');
    const field = (name, label, type = 'text') => {
      const group = el('div', 'project-field'), caption = el('label', '', label); const id = 'meeting-' + name;
      const input = el(type === 'select' ? 'select' : type === 'textarea' ? 'textarea' : 'input'); input.name = name; input.id = id; caption.htmlFor = id;
      if (input.tagName === 'INPUT') input.type = type;
      if (type === 'textarea') { input.maxLength = 1000; input.rows = 3; }
      group.append(caption, input); form.append(group); return input;
    };
    const date = field('wallTime', 'Preferred date and time', 'datetime-local'); date.required = true;
    const zone = field('timeZone', 'Time zone', 'select');
    const zones = [...new Set([viewerZone, 'UTC', ...(Intl.supportedValuesOf?.('timeZone') || ['Asia/Karachi', 'America/New_York', 'Europe/London', 'Australia/Sydney'])])].sort();
    for (const value of zones) { const option = el('option', '', value.replaceAll('_', ' ')); option.value = value; zone.append(option); }
    zone.value = viewerZone;
    const duration = field('durationMinutes', 'Duration', 'select');
    for (const minutes of [15, 30, 45, 60]) { const option = el('option', '', minutes + ' minutes'); option.value = String(minutes); duration.append(option); } duration.value = '30';
    const note = field('note', 'What would you like to discuss? (optional)', 'textarea');
    if (draft) for (const [name, value] of Object.entries(draft)) { const input = form.elements.namedItem(name); if (input) input.value = value; }
    const submit = el('button', 'portal-button portal-button-primary', 'Request this time'); submit.type = 'submit'; form.append(submit);
    form.addEventListener('input', capture); form.addEventListener('change', capture);
    form.addEventListener('submit', async event => {
      event.preventDefault(); if (!form.reportValidity() || busy) return;
      try {
        const startAt = wallTimeToInstant(date.value, zone.value), starts = +new Date(startAt);
        if (starts < Date.now() + 10 * 60 * 1000 || starts > Date.now() + 180 * 24 * 60 * 60 * 1000) throw new Error('Request a meeting between 10 minutes and 180 days from now.');
        await act('requestMeeting', { startAt, timeZone: zone.value, durationMinutes: Number(duration.value), note: note.value }, status);
      } catch (error) { status.textContent = error.message; }
    });
    heading.append(form); container.append(status);
  }
  function reset() { draft = null; identity = ''; busy = false; container.replaceChildren(); }
  return { render, reset };
}
