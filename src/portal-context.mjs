export function resolveCaseReference(search, catalog) {
  const parameters = new URLSearchParams(search);
  if (parameters.getAll('project').length !== 1) return null;
  const slug = parameters.get('project');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug || '') || slug.length > 80 || !Array.isArray(catalog)) return null;
  const match = catalog.find(item => item?.slug === slug && typeof item.name === 'string');
  return match ? { slug: match.slug, name: match.name, href: '/work/' + encodeURIComponent(match.slug) + '/' } : null;
}

export function appendCaseReference(draft, reference) {
  const line = "I’m interested in a project similar to " + reference.name + '.';
  return draft.includes(line) ? draft : draft.trim() ? draft + '\n\n' + line : line;
}

// Context is a public case-study reference. It never sends a chat message,
// changes a brief, or overwrites an existing private draft automatically.
export function mountPortalContext({ app, getUser, getConversationId, onAttachReference = () => {} }) {
  const key = 'ansar-portal-case-reference';
  let reference = null, dismissed = false, generation = 0;
  const catalog = fetch('/assets/project-index.json', { cache: 'no-cache' })
    .then(response => response.ok ? response.json() : []).catch(() => []);
  function element(tag, className, text) {
    const node = document.createElement(tag); node.className = className;
    if (text !== undefined) node.textContent = text; return node;
  }
  function reset() { generation++; for (const item of app.querySelectorAll('[data-portal-case-reference]')) item.remove(); }
  async function refresh() {
    const version = ++generation, entries = await catalog;
    if (version !== generation || dismissed) return;
    let search = location.search;
    if (!new URLSearchParams(search).has('project')) {
      try { const saved = sessionStorage.getItem(key); if (saved) search = '?project=' + encodeURIComponent(saved); } catch {}
    }
    reference = resolveCaseReference(search, entries);
    for (const item of app.querySelectorAll('[data-portal-case-reference]')) item.remove();
    if (!reference || app.dataset.ownerEntry === 'true' || getUser()?.role === 'owner') return;
    try { sessionStorage.setItem(key, reference.slug); } catch {}
    const user = getUser(), container = element('aside', 'portal-case-context'); container.dataset.portalCaseReference = '';
    const copy = element('div', 'portal-case-context-copy');
    const heading = element('a', 'portal-case-context-title', 'Inspired by ' + reference.name); heading.href = reference.href;
    const note = element('p', '', user ? 'Use this reference to explain what you want to build.' : 'This project reference will be ready when you open your conversation.');
    copy.append(heading, note); container.append(copy);
    const actions = element('div', 'portal-case-context-actions');
    if (user?.role === 'client' && getConversationId()) {
      const add = element('button', 'portal-text-button', 'Add to message'); add.type = 'button';
      add.addEventListener('click', () => {
        const input = app.querySelector('#portal-message'); if (!input || !getConversationId()) return;
        const next = appendCaseReference(input.value, reference);
        if (next.length > input.maxLength) { note.textContent = 'Your draft is too long to add the reference. Your text has been kept.'; return; }
        input.value = next; input.dispatchEvent(new Event('input', { bubbles: true })); input.focus();
        note.textContent = 'Added to your draft. Review it and choose Send message.';
      });
      const brief = element('button', 'portal-text-button', 'Use in project brief'); brief.type = 'button';
      brief.addEventListener('click', () => onAttachReference(reference.slug, reference.name)); actions.append(add, brief);
    }
    const close = element('button', 'portal-text-button', 'Dismiss'); close.type = 'button';
    close.addEventListener('click', () => {
      dismissed = true; reset(); try { sessionStorage.removeItem(key); } catch {}
      const url = new URL(location.href); url.searchParams.delete('project'); history.replaceState(null, '', url.pathname + url.search + url.hash);
    });
    actions.append(close); container.append(actions);
    const description = app.querySelector('[data-portal-auth-description]');
    const notice = app.querySelector('[data-portal-chat-notice]') || app.querySelector('.portal-chat-notice');
    if (user && notice) notice.after(container);
    else if (description) description.after(container);
  }
  const observer = new MutationObserver(records => {
    if (records.some(record => ['data-authenticated', 'data-role', 'data-thread-state'].includes(record.attributeName))) void refresh();
  });
  observer.observe(app, { attributes: true, attributeFilter: ['data-authenticated', 'data-role', 'data-thread-state'] });
  void refresh();
  return { refresh, reset };
}
