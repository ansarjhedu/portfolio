const pattern = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function messageSearchParts(value, query) {
  const text = typeof value === 'string' ? value : '';
  if (typeof query !== 'string' || !query.trim() || query.length > 80) return [{ text, match: false }];
  const parts = []; let position = 0, matches = 0;
  for (const found of text.matchAll(new RegExp(pattern(query.trim()), 'gi'))) {
    if (matches++ >= 40) break;
    if (found.index > position) parts.push({ text: text.slice(position, found.index), match: false });
    parts.push({ text: found[0], match: true }); position = found.index + found[0].length;
  }
  if (position < text.length || !parts.length) parts.push({ text: text.slice(position), match: false });
  return parts;
}
export function messageSearchSnippet(value, query) {
  const text = typeof value === 'string' ? value : '';
  if (text.length <= 240) return text;
  const match = typeof query === 'string' && query.trim() ? new RegExp(pattern(query.trim().slice(0, 80)), 'i').exec(text) : null;
  let start = Math.max(0, (match?.index || 0) - 60), end = Math.min(text.length, start + 240);
  if (start > 0 && /[\uDC00-\uDFFF]/.test(text[start])) start--;
  if (end < text.length && /[\uD800-\uDBFF]/.test(text[end - 1])) end++;
  return (start ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
}

export function createMessageSearch({ app, api, getUser, getConversationId, getPeerName, renderFileLink }) {
  const $ = selector => app.querySelector(selector);
  const dialog = $('[data-message-search-dialog]'), form = $('[data-message-search-form]');
  const input = $('[data-message-search-input]'), results = $('[data-message-search-results]');
  const status = $('[data-message-search-status]'), pagination = $('[data-message-search-pagination]');
  const back = $('[data-message-search-back]'), title = $('[data-message-search-title]');
  const previous = $('[data-message-search-previous]'), next = $('[data-message-search-next]');
  let generation = 0, request = 0, scope = '', query = '', cursors = [null], page = 0, resultPage = null;
  let pending = false, showingContext = false, resultScrollTop = 0, selectedResult = null;
  const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; };
  const identity = () => getUser()?.id && getConversationId() ? JSON.stringify([getUser().id, getConversationId()]) : '';
  const current = (token, version) => token === generation && version === request && identity() === scope && Boolean(scope);
  function highlight(parent, text) {
    for (const part of messageSearchParts(text, query)) parent.append(part.match ? el('mark', '', part.text) : document.createTextNode(part.text));
  }
  function date(value) { return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value)); }
  function author(message) { return message.senderRole === getUser()?.role ? 'You' : message.senderRole === 'owner' ? 'Ansar' : getPeerName() || 'Client'; }
  function busy(value) {
    pending = value; form.setAttribute('aria-busy', String(value));
    form.querySelector('button[type="submit"]').disabled = value;
    const sameQuery = input.value.trim() === query;
    previous.disabled = value || !sameQuery || page === 0; next.disabled = value || !sameQuery || !resultPage?.hasMore;
    for (const button of results.querySelectorAll('button')) button.disabled = value;
  }
  function empty(heading, copy) {
    const box = el('div', 'portal-search-empty'); box.append(el('h3', '', heading), el('p', '', copy)); results.replaceChildren(box);
  }
  function renderResults() {
    showingContext = false; form.hidden = false; back.hidden = true; title.textContent = 'Search this conversation';
    results.setAttribute('aria-label', 'Search results');
    results.replaceChildren(); pagination.hidden = !resultPage?.messages.length;
    if (!resultPage) { empty('Find the details you need', 'Search for a phrase, a website link, or a shared file name.'); return; }
    if (!resultPage.messages.length) { empty('No matching messages', 'Try a different phrase or file name.'); status.textContent = 'No matches found.'; return; }
    status.textContent = resultPage.messages.length + ' match' + (resultPage.messages.length === 1 ? '' : 'es') + ' for “' + query + '” on this page · ' + (page === 0 ? 'Newest first' : 'Page ' + (page + 1));
    for (const message of resultPage.messages) {
      const button = el('button', 'portal-search-result'); button.type = 'button'; button.dataset.searchMessageId = message.id;
      const meta = el('span', 'portal-search-result-meta'); meta.append(el('strong', '', author(message)), el('time', '', date(message.createdAt)));
      const body = el('span', 'portal-search-result-body'); highlight(body, messageSearchSnippet(message.body, query));
      button.append(meta, body);
      for (const file of message.attachments || []) { const name = el('span', 'portal-search-result-file'); highlight(name, file.name); button.append(name); }
      button.append(el('span', 'portal-search-result-action', 'View message context'));
      button.addEventListener('click', () => openContext(message.id)); results.append(button);
    }
    previous.disabled = page === 0 || input.value.trim() !== query; next.disabled = !resultPage.hasMore || input.value.trim() !== query;
  }
  async function search({ older = false, newer = false } = {}) {
    if (pending || !identity()) return;
    const value = input.value.trim(); input.setCustomValidity('');
    if (value.length < 2 || value.length > 80) { input.setCustomValidity('Enter between 2 and 80 characters.'); input.reportValidity(); return; }
    if (value !== query) { older = false; newer = false; }
    const candidatePage = older ? page + 1 : newer ? page - 1 : 0;
    const cursor = older ? resultPage?.nextCursor : newer ? cursors[candidatePage] : null;
    if ((older && !cursor) || candidatePage < 0) return;
    const token = generation, version = ++request, selected = getConversationId();
    busy(true); status.textContent = 'Searching this conversation…';
    try {
      const response = await api('/conversations/' + selected + '/search?q=' + encodeURIComponent(value) + '&limit=20' + (cursor ? '&before=' + encodeURIComponent(cursor) : ''));
      if (!current(token, version)) return;
      if (!older && !newer) cursors = [null];
      if (older) cursors[candidatePage] = cursor;
      query = value; page = candidatePage; resultPage = response; renderResults(); results.scrollTop = 0;
    } catch (error) { if (current(token, version)) status.textContent = error.message || 'Search could not be completed. Please try again.'; }
    finally { if (current(token, version)) busy(false); }
  }
  async function openContext(messageId) {
    if (pending) return;
    const token = generation, version = ++request, selected = getConversationId();
    resultScrollTop = results.scrollTop; selectedResult = messageId; busy(true); status.textContent = 'Opening message context…';
    try {
      const response = await api('/conversations/' + selected + '/message-context?messageId=' + encodeURIComponent(messageId));
      if (!current(token, version)) return;
      showingContext = true; form.hidden = true; back.hidden = false; pagination.hidden = true;
      results.setAttribute('aria-label', 'Message context');
      title.textContent = 'Message context'; status.textContent = 'Messages around the selected result.'; results.replaceChildren();
      if (response.hasBefore) results.append(el('p', 'portal-search-context-note', 'Earlier messages are available in the conversation.'));
      for (const message of response.messages) {
        const card = el('article', 'portal-search-context-message'); card.dataset.own = String(message.senderRole === getUser()?.role);
        const anchor = message.id === response.anchorId; card.dataset.match = String(anchor);
        const meta = el('div', 'portal-search-result-meta'); meta.append(el('strong', '', author(message)), el('time', '', date(message.createdAt))); card.append(meta);
        if (anchor) card.append(el('span', 'portal-search-match-label', 'Selected message'));
        const body = el('p', 'portal-search-context-body'); highlight(body, message.body || ''); card.append(body);
        for (const file of message.attachments || []) card.append(renderFileLink(file));
        if (message.removedAttachmentCount) card.append(el('small', 'portal-search-context-note', 'An attachment was removed.'));
        results.append(card);
      }
      if (response.hasAfter) results.append(el('p', 'portal-search-context-note', 'Later messages are available in the conversation.'));
      results.querySelector('[data-match="true"]')?.scrollIntoView({ block: 'center', behavior: 'instant' }); back.focus();
    } catch (error) { if (current(token, version)) status.textContent = error.message || 'This message could not be opened. Try searching again.'; }
    finally { if (current(token, version)) busy(false); }
  }
  form.addEventListener('submit', event => { event.preventDefault(); search(); });
  input.addEventListener('input', () => { input.setCustomValidity(''); previous.disabled = true; next.disabled = true; });
  previous.addEventListener('click', () => search({ newer: true })); next.addEventListener('click', () => search({ older: true }));
  back.addEventListener('click', () => {
    if (pending) return;
    renderResults(); results.scrollTop = resultScrollTop;
    [...results.querySelectorAll('[data-search-message-id]')].find(node => node.dataset.searchMessageId === selectedResult)?.focus({ preventScroll: true });
  });
  $('[data-message-search-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { if (!dialog.open) { generation++; pending = false; busy(false); } });
  function reset() {
    generation++; request++; scope = ''; query = ''; cursors = [null]; page = 0; resultPage = null; pending = false; showingContext = false;
    if (dialog.open) dialog.close();
    input.value = ''; input.setCustomValidity(''); status.textContent = ''; renderResults(); busy(false);
  }
  for (const control of app.querySelectorAll('[data-portal-message-search-toggle]')) control.addEventListener('click', () => {
    if (!identity()) return;
    if (scope !== identity()) reset();
    scope = identity();
    const menu = control.closest('details'); if (menu) { menu.open = false; menu.querySelector('summary').focus(); }
    if (showingContext) renderResults();
    if (!dialog.open) dialog.showModal(); input.focus();
    if (query) search();
  });
  return { reset, close: () => { if (dialog.open) dialog.close(); } };
}
