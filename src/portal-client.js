import { conversationDraftKey } from './project-workspace-state.mjs';
import { createProjectWorkspace } from './project-workspace-client.js';
import { createMessageSearch } from './portal-message-search.js';
import { mountPortalContext } from './portal-context.mjs';
import { compareMessages, messageCursor, outgoingMessage, entryDraftAction, deliveredOutgoing } from './portal-state.mjs';

const portalApp = document.querySelector('[data-portal-app]');
if (portalApp) startPortal(portalApp);

function startPortal(app) {
  const $ = selector => app.querySelector(selector);
  const $$ = selector => [...app.querySelectorAll(selector)];
  const entry = $('[data-portal-entry]');
  const workspace = $('[data-portal-workspace]');
  const emailForm = $('[data-portal-email-form]');
  const codeForm = $('[data-portal-code-form]');
  const messageForm = $('[data-portal-message-form]');
  const emailInput = $('#portal-email');
  const nameInput = $('#portal-name');
  const firstMessage = $('#portal-first-message');
  const contextDetails = $('[data-portal-context]');
  const messageInput = $('#portal-message');
  const timeline = $('[data-portal-timeline]');
  const welcomeTemplate = $('[data-portal-chat-welcome]').cloneNode(true);
  const ownerEmptyTemplate = $('[data-portal-inbox-empty]');
  const initialAvatar = $('[data-portal-chat-avatar]').cloneNode(true);
  const liveStatus = $('[data-portal-live-status]');
  const resources = $('[data-portal-resources]');
  const accountDialog = $('[data-portal-account-dialog]');
  const availabilityDialog = $('[data-portal-settings]');
  const availabilityToggle = $('[data-portal-settings-toggle]');
  const passwordForm = $('[data-portal-password-form]');
  const ownerEntry = app.dataset.ownerEntry === 'true';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  const compactWorkspace = matchMedia('(max-width: 900px)');
  const themeKey = 'ansar-portal-theme';
  let savedTheme;
  try { savedTheme = localStorage.getItem(themeKey); } catch {}
  function setPortalTheme(value) {
    const dark = value === 'dark';
    app.dataset.portalTheme = dark ? 'dark' : 'light';
    for (const button of $$('[data-portal-theme-toggle]')) {
      const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
      button.setAttribute('aria-pressed', String(dark)); button.title = label;
      button.querySelector('[data-portal-theme-label]').textContent = label;
    }
  }
  setPortalTheme(['light', 'dark'].includes(savedTheme) ? savedTheme : systemTheme.matches ? 'dark' : 'light');
  for (const button of $$('[data-portal-theme-toggle]')) button.addEventListener('click', () => {
    savedTheme = app.dataset.portalTheme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(themeKey, savedTheme); } catch {}
    setPortalTheme(savedTheme);
  });
  systemTheme.addEventListener('change', event => { if (!['dark', 'light'].includes(savedTheme)) setPortalTheme(event.matches ? 'dark' : 'light'); });
  window.addEventListener('storage', event => {
    if (event.key === themeKey) {
      savedTheme = event.newValue;
      setPortalTheme(['light', 'dark'].includes(savedTheme) ? savedTheme : systemTheme.matches ? 'dark' : 'light');
    }
  });
  let user = null, conversationId = null, conversations = [], pendingFiles = [];
  let messages = new Map(), selectionVersion = 0, sessionVersion = 0;
  let receiveCursor = null, hasEarlier = false, earliestCursor = null;
  let loadingVersion = null, lastReadCursor = null;
  let sending = false, uploading = false, activeView = 'active', lastRender = '';
  let challenge = null, pendingSend = null, polling = false, lastHeartbeat = 0;
  let requestingCode = false, verifyingCode = false, signingOut = false;
  let lastResourceRefresh = 0, lastFileCountRefresh = 0, authAvailable = false, passwordAvailable = false;
  let fileCountRequest = 0;
  let authMode = ownerEntry ? 'password' : 'register';
  let loginPending = false, refreshPromise = null, logoutAfterPassword = false, passwordSaving = false;
  let ownerView = 'conversations', inquiryFilter = 'new', inquiries = [], selectedInquiry = null, inquiryCursor = null;
  let inquiryRequest = 0, inquiryLoading = false, inquiryBusy = false, lastInquiryRefresh = 0, lastStorageRefresh = 0;
  let storageSummary = null, storageLoading = false;
  let sidebarCollapsed = false;
  const ownerAccountMenus = $$('[data-portal-owner-account-menu]');
  const pinnedAccountMenus = new Set(), accountMenuTimers = new Map();
  const deletingFiles = new Set();
  let availability = { status: 'away', message: 'You can leave a message.' };
  const loginDraftKey = 'ansar-portal-draft';
  const challengeKey = 'ansar-portal-challenge';

  function element(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  }
  const draftKey = (prefix, id) => conversationDraftKey(prefix, user?.id, id);
  function stored(key) {
    try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; }
  }
  function store(key, value) {
    try { value === null ? sessionStorage.removeItem(key) : sessionStorage.setItem(key, JSON.stringify(value)); } catch {}
  }
  function syncSidebar() {
    const collapsed = user?.role === 'owner' && sidebarCollapsed;
    const effective = collapsed && !compactWorkspace.matches && ownerView === 'conversations';
    const sidebar = $('[data-portal-sidebar]');
    const hadFocus = sidebar.contains(document.activeElement);
    app.dataset.sidebarCollapsed = String(collapsed);
    for (const button of $$('[data-portal-sidebar-toggle]')) {
      const label = collapsed ? 'Expand conversations' : 'Collapse conversations';
      button.setAttribute('aria-expanded', String(!collapsed)); button.setAttribute('aria-label', label); button.title = label;
    }
    if (effective && hadFocus) $('.portal-workspace-nav [data-portal-sidebar-toggle]')?.focus();
    sidebar.inert = effective;
  }
  function setSidebarCollapsed(value, persist = true) {
    if (user?.role !== 'owner') value = false;
    sidebarCollapsed = Boolean(value); syncSidebar();
    if (persist && user?.role === 'owner') {
      try { localStorage.setItem('ansar-owner-sidebar-collapsed:' + user.id, String(sidebarCollapsed)); } catch {}
    }
  }
  for (const button of $$('[data-portal-sidebar-toggle]')) button.addEventListener('click', () => {
    if (user?.role === 'owner' && !compactWorkspace.matches) setSidebarCollapsed(!sidebarCollapsed);
  });
  compactWorkspace.addEventListener('change', () => { syncSidebar(); closeOwnerAccounts(); });
  function closeOwnerAccounts() {
    for (const timer of accountMenuTimers.values()) clearTimeout(timer);
    accountMenuTimers.clear(); pinnedAccountMenus.clear();
    for (const menu of ownerAccountMenus) menu.open = false;
  }
  function scheduleAccountClose(menu, delay = 160) {
    clearTimeout(accountMenuTimers.get(menu));
    accountMenuTimers.set(menu, setTimeout(() => {
      if (!pinnedAccountMenus.has(menu) && !menu.contains(document.activeElement)) menu.open = false;
    }, delay));
  }
  for (const menu of ownerAccountMenus) {
    const trigger = menu.querySelector('summary');
    menu.addEventListener('pointerenter', event => {
      if (user?.role !== 'owner' || event.pointerType === 'touch') return;
      clearTimeout(accountMenuTimers.get(menu)); menu.open = true;
    });
    menu.addEventListener('pointerleave', () => scheduleAccountClose(menu));
    menu.addEventListener('focusin', () => { if (user?.role === 'owner') menu.open = true; });
    menu.addEventListener('focusout', () => scheduleAccountClose(menu, 0));
    trigger.addEventListener('click', event => {
      event.preventDefault(); if (user?.role !== 'owner') return;
      const pinned = !pinnedAccountMenus.has(menu); closeOwnerAccounts();
      if (pinned) pinnedAccountMenus.add(menu); menu.open = pinned;
    });
    menu.addEventListener('toggle', () => trigger.setAttribute('aria-expanded', String(menu.open)));
    menu.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !menu.open) return;
      event.preventDefault(); event.stopPropagation(); closeOwnerAccounts(); trigger.focus(); menu.open = false;
    });
  }
  document.addEventListener('pointerdown', event => {
    if (!ownerAccountMenus.some(menu => menu.contains(event.target))) closeOwnerAccounts();
  });
  function busy(button, value) {
    if (!button) return;
    button.disabled = value;
    button.setAttribute('aria-busy', String(value));
    const label = button.querySelector('[data-portal-button-label]');
    if (label) label.textContent = value ? button.dataset.busyLabel : button.dataset.idleLabel;
  }
  function resizeComposer() {
    if (messageForm.hidden || !messageInput.isConnected) return;
    messageInput.style.height = '0px';
    const height = Math.min(132, Math.max(44, messageInput.scrollHeight));
    messageInput.style.height = height + 'px';
    messageInput.style.overflowY = messageInput.scrollHeight > height ? 'auto' : 'hidden';
  }
  function displayFileCount(value) {
    const count = Number.isSafeInteger(value) && value >= 0 ? value : null;
    $('[data-portal-file-count]').textContent = count === null ? '—' : String(count);
    $('[data-portal-resources-toggle]').setAttribute('aria-label', count === null
      ? 'View shared files and links' : 'View shared files and links, ' + count + (count === 1 ? ' file' : ' files'));
  }
  async function refreshFileCount() {
    if (!conversationId || !user) return;
    const selected = conversationId, version = selectionVersion, request = ++fileCountRequest;
    const result = await api('/conversations/' + selected + '/file-count');
    if (version !== selectionVersion || selected !== conversationId || request !== fileCountRequest || !user) return;
    displayFileCount(result.fileCount); lastFileCountRefresh = Date.now();
  }
  async function portalRequest(path, { method = 'GET', body, timeout = 15000 } = {}) {
    return fetch('/api/portal' + path, {
      method, credentials: 'same-origin', cache: 'no-store',
      headers: body === undefined ? { Accept: 'application/json' } : { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    });
  }
  async function rawApi(path, options) {
    return responseJSON(await portalRequest(path, options));
  }
  async function responseJSON(response) {
    const result = await response.json().catch(() => null);
    if (!response.ok || result?.ok !== true) {
      const error = new Error(result?.message || 'The workspace could not be reached. Please try again.');
      error.status = response.status;
      throw error;
    }
    return result;
  }
  async function renewSession() {
    if (refreshPromise) return refreshPromise;
    const renew = async () => {
      // Another tab may have refreshed the shared cookies while this one waited.
      const current = await rawApi('/session');
      if (current.authenticated) return current;
      await rawApi('/auth/refresh', { method: 'POST', body: {} });
      return rawApi('/session');
    };
    refreshPromise = (navigator.locks?.request
      ? navigator.locks.request('ansar-portal-session-refresh', renew) : renew()).finally(() => { refreshPromise = null; });
    return refreshPromise;
  }
  async function authenticatedRequest(path, options) {
    let response = await portalRequest(path, options);
    if (response.status === 401 && !/^\/auth\/(?:login|request|verify|refresh|logout)$/.test(path)) {
      await renewSession(); response = await portalRequest(path, options);
    }
    return response;
  }
  async function api(path, options) { return responseJSON(await authenticatedRequest(path, options)); }
  function readableError(error) {
    return error.name === 'TimeoutError' || error.name === 'AbortError'
      ? 'The request took too long. Your message is still here; please try again.'
      : error.message || 'Something went wrong. Please try again.';
  }
  function time(value, date = false) {
    const instant = new Date(value);
    if (!Number.isFinite(instant.getTime())) return '';
    return new Intl.DateTimeFormat(undefined, date
      ? { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }
      : { hour: 'numeric', minute: '2-digit' }).format(instant);
  }
  function size(bytes) {
    return bytes >= 1048576 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.ceil(bytes / 1024)) + ' KB';
  }
  function safeURL(value) {
    try {
      const url = new URL(value);
      return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url : null;
    } catch { return null; }
  }
  function linkText(parent, text) {
    const expression = /https?:\/\/[^\s<>"']+/gi;
    let from = 0;
    for (const match of text.matchAll(expression)) {
      parent.append(document.createTextNode(text.slice(from, match.index)));
      const cleaned = match[0].replace(/[),.;!?]+$/, '');
      const url = safeURL(cleaned);
      if (url) {
        const anchor = element('a', '', cleaned);
        anchor.href = url.href; anchor.target = '_blank'; anchor.rel = 'noopener noreferrer';
        parent.append(anchor, document.createTextNode(match[0].slice(cleaned.length)));
      } else parent.append(document.createTextNode(match[0]));
      from = match.index + match[0].length;
    }
    parent.append(document.createTextNode(text.slice(from)));
  }
  function applyAvailability(value) {
    availability = value || { status: 'away', message: '' };
    const labels = { available: 'Available to chat', busy: 'Busy · Replies may take a little longer', away: 'Away · You can leave a message' };
    const label = labels[availability.status] || labels.away;
    app.dataset.availability = ['available', 'busy', 'away'].includes(availability.status) ? availability.status : 'away';
    for (const target of $$('[data-portal-availability]')) {
      target.dataset.status = availability.status;
      target.querySelector('span').textContent = label;
    }
    if (user?.role === 'client') {
      $('[data-portal-chat-subtitle]').textContent = label;
      $('[data-portal-chat-avatar]').setAttribute('role', 'img');
      $('[data-portal-chat-avatar]').setAttribute('aria-label', 'Muhammad Ansar · ' + label);
    }
    const ownerStatus = $('[data-portal-owner-status]');
    if (ownerStatus) {
      ownerStatus.textContent = { available: 'You’re available', busy: 'You’re busy', away: 'You’re away' }[availability.status] || 'You’re away';
      ownerStatus.dataset.status = availability.status;
    }
  }
  function saveEntryDraft() {
    const previous = stored(loginDraftKey);
    const email = emailInput.value.trim().toLowerCase();
    const draft = firstMessage?.value || '';
    store(loginDraftKey, {
      email, name: nameInput?.value || '', draft,
      clientMessageId: previous?.email === email && previous?.draft === draft ? previous.clientMessageId : crypto.randomUUID(),
    });
  }
  for (const input of [emailInput, nameInput, firstMessage].filter(Boolean)) input.addEventListener('input', saveEntryDraft);
  const existingDraft = stored(loginDraftKey);
  if (existingDraft) {
    emailInput.value = existingDraft.email || '';
    if (nameInput) nameInput.value = existingDraft.name || '';
    if (firstMessage) firstMessage.value = existingDraft.draft || '';
    if (contextDetails && (nameInput.value || firstMessage.value)) contextDetails.open = true;
  }

  function showEntry(message = '') {
    messageSearch.reset();
    for (const button of $$('[data-portal-message-search-toggle]')) button.hidden = true;
    fileCountRequest += 1; lastFileCountRefresh = 0; displayFileCount(null);
    projectWorkspace.reset(); caseContext.reset();
    sessionVersion += 1; selectionVersion += 1;
    user = null; conversationId = null; conversations = []; messages.clear(); pendingFiles = [];
    closeOwnerAccounts(); setSidebarCollapsed(false, false);
    for (const item of $$('[data-portal-self-email], [data-portal-self-name]')) item.textContent = '';
    for (const menu of ownerAccountMenus) menu.querySelector('summary').setAttribute('aria-label', 'Account options');
    pendingSend = null; lastRender = ''; receiveCursor = null; lastReadCursor = null;
    app.dataset.authenticated = 'false'; delete app.dataset.role;
    delete app.dataset.threadState;
    app.dataset.resourcesOpen = 'false'; app.dataset.mobileThread = 'false';
    ownerView = 'conversations'; app.dataset.ownerView = ownerView;
    inquiryRequest += 1; inquiries = []; selectedInquiry = null; inquiryCursor = null;
    storageSummary = null; lastInquiryRefresh = 0; lastStorageRefresh = 0;
    $('[data-portal-inquiry-list]').replaceChildren(); $('[data-portal-inquiry-detail]').replaceChildren();
    $('[data-portal-storage-metrics]').replaceChildren(); $('[data-portal-storage-eligible]').textContent = '';
    $('[data-portal-notification-summary]').textContent = '';
    $('[data-portal-inquiry-status]').textContent = ''; $('[data-portal-storage-status]').textContent = '';
    updateInquiryCounts();
    $('[data-portal-inquiries]').hidden = true; $('[data-portal-storage]').hidden = true;
    $('[data-portal-owner-mobile-nav]').hidden = true;
    for (const dialog of app.querySelectorAll('[data-portal-action-dialog]')) dialog.close();
    workspace.hidden = true; entry.hidden = false; resources.hidden = true;
    if (accountDialog.open) accountDialog.close();
    passwordForm.reset(); $('#portal-login-password').value = '';
    $('[data-portal-resources-toggle]').setAttribute('aria-expanded', 'false');
    closeAvailability();
    $('[data-portal-loading]').hidden = true;
    $('[data-portal-bottom-note]').hidden = true;
    $('[data-portal-conversations]').replaceChildren();
    timeline.replaceChildren(welcomeTemplate.cloneNode(true));
    $('[data-portal-files]').replaceChildren(); $('[data-portal-links]').replaceChildren();
    emailForm.hidden = false; codeForm.hidden = true;
    if (contextDetails) contextDetails.open = Boolean(nameInput.value || firstMessage.value);
    $('[data-portal-auth-error]').textContent = message;
    setAuthMode(authMode);
    challenge = stored(challengeKey);
    if (!ownerEntry && authAvailable && challenge?.expiresAt > Date.now()) showCode(false);
    else { challenge = null; store(challengeKey, null); }
  }
  function showCode(focus = true) {
    emailForm.hidden = true; codeForm.hidden = false;
    $('[data-portal-code-fallback]').hidden = true;
    const modes = $('.portal-auth-modes'); if (modes) modes.hidden = true;
    $('[data-portal-code-email]').textContent = challenge.email;
    $('[data-portal-code-error]').textContent = '';
    $('#portal-code').value = '';
    if (focus) $('#portal-code').focus();
    updateCountdown();
  }
  function updateCountdown() {
    if (!challenge) return;
    const seconds = Math.max(0, Math.ceil((challenge.resendAt - Date.now()) / 1000));
    $('[data-portal-resend]').disabled = seconds > 0;
    $('[data-portal-code-countdown]').textContent = challenge.expiresAt <= Date.now()
      ? 'Your code has expired. Request another code to continue.'
      : seconds ? 'You can request another code in ' + seconds + 's.' : 'You can request a new code if it hasn’t arrived.';
  }
  async function requestCode() {
    if (requestingCode) return;
    requestingCode = true;
    saveEntryDraft();
    const button = $('[data-portal-request-button]');
    busy(button, true); busy($('[data-portal-resend]'), true);
    $('[data-portal-auth-error]').textContent = ''; $('[data-portal-code-error]').textContent = '';
    try {
      const email = emailInput.value.trim();
      const result = await api('/auth/request', { method: 'POST', body: { email, ...(nameInput?.value.trim() ? { name: nameInput.value.trim() } : {}) } });
      challenge = { email, challengeId: result.challengeId, resendAt: Date.now() + result.resendAfter * 1000, expiresAt: Date.now() + result.expiresIn * 1000 };
      store(challengeKey, challenge); showCode();
    } catch (error) {
      (codeForm.hidden ? $('[data-portal-auth-error]') : $('[data-portal-code-error]')).textContent = readableError(error);
    } finally { requestingCode = false; busy(button, false); busy($('[data-portal-resend]'), false); updateCountdown(); }
  }
  function setAuthMode(mode) {
    authMode = ownerEntry ? 'password' : mode;
    const passwordMode = authMode === 'password';
    $('#portal-login-password').disabled = !passwordMode;
    $('#portal-login-password').required = passwordMode;
    $('[data-portal-login-password]').hidden = !passwordMode;
    if (contextDetails) contextDetails.hidden = passwordMode;
    for (const field of [nameInput, firstMessage].filter(Boolean)) field.disabled = passwordMode;
    $('[data-portal-auth-title]').textContent = ownerEntry ? 'Welcome back, Ansar.' : passwordMode ? 'Welcome back.' : 'Start a conversation.';
    $('[data-portal-auth-description]').textContent = passwordMode ? 'Sign in to pick up your conversation.' : 'Verify your email to open your private space.';
    $('[data-portal-auth-note]').textContent = passwordMode ? 'Your messages and files stay together.' : 'Email verification helps prevent spam.';
    const button = $('[data-portal-request-button]');
    button.dataset.idleLabel = passwordMode ? 'Sign in' : 'Send verification code';
    button.dataset.busyLabel = passwordMode ? 'Signing in…' : 'Sending code…';
    button.querySelector('[data-portal-button-label]').textContent = button.dataset.idleLabel;
    button.disabled = passwordMode ? !passwordAvailable : !authAvailable;
    $('[data-portal-unavailable]').hidden = passwordMode ? passwordAvailable : authAvailable;
    $('[data-portal-code-fallback]').hidden = !passwordMode || ownerEntry;
    for (const tab of $$('[data-portal-auth-mode]')) tab.setAttribute('aria-pressed', String(tab.dataset.portalAuthMode === authMode));
    const modes = $('.portal-auth-modes'); if (modes) modes.hidden = false;
  }
  for (const tab of $$('[data-portal-auth-mode]')) tab.addEventListener('click', () => {
    codeForm.hidden = true; emailForm.hidden = false;
    challenge = null; store(challengeKey, null);
    $('[data-portal-auth-error]').textContent = ''; setAuthMode(tab.dataset.portalAuthMode);
  });
  $('[data-portal-use-code]').addEventListener('click', () => setAuthMode('register'));
  async function passwordLogin() {
    if (loginPending) return;
    loginPending = true; const button = $('[data-portal-request-button]'); busy(button, true);
    $('[data-portal-auth-error]').textContent = '';
    try {
      const result = await api('/auth/login', { method: 'POST', body: { email: emailInput.value.trim(), password: $('#portal-login-password').value } });
      $('#portal-login-password').value = ''; challenge = null; store(challengeKey, null);
      await openWorkspace(result);
    } catch (error) { $('[data-portal-auth-error]').textContent = readableError(error); }
    finally { loginPending = false; busy(button, false); }
  }
  emailForm.addEventListener('submit', event => {
    event.preventDefault(); if (emailForm.reportValidity()) authMode === 'password' ? passwordLogin() : requestCode();
  });
  emailForm.addEventListener('invalid', event => {
    if (contextDetails?.contains(event.target)) contextDetails.open = true;
  }, true);
  $('[data-portal-resend]').addEventListener('click', requestCode);
  $('[data-portal-change-email]').addEventListener('click', () => {
    challenge = null; store(challengeKey, null); codeForm.hidden = true; emailForm.hidden = false; emailInput.focus();
    setAuthMode('register');
  });
  $('#portal-code').addEventListener('input', event => { event.target.value = event.target.value.replace(/\D/g, '').slice(0, 6); });
  codeForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!challenge || verifyingCode || !codeForm.reportValidity()) return;
    verifyingCode = true;
    const button = $('[data-portal-verify-button]'); busy(button, true);
    $('[data-portal-code-error]').textContent = '';
    try {
      const result = await api('/auth/verify', { method: 'POST', body: { challengeId: challenge.challengeId, code: $('#portal-code').value } });
      challenge = null; store(challengeKey, null); $('#portal-code').value = '';
      await openWorkspace(result);
    } catch (error) { $('[data-portal-code-error]').textContent = readableError(error); }
    finally { verifyingCode = false; busy(button, false); }
  });

  function showEmpty(parent, title, text) {
    const box = element('div', 'portal-empty');
    box.append(element('strong', '', title), element('span', '', text)); parent.replaceChildren(box);
  }
  function confirmAction({ title, message, label = 'Delete' }) {
    return new Promise(resolve => {
      const dialog = element('dialog', 'portal-account-dialog portal-action-dialog');
      dialog.dataset.portalActionDialog = '';
      const heading = element('h2', '', title); heading.id = 'portal-action-' + crypto.randomUUID();
      dialog.setAttribute('aria-labelledby', heading.id);
      const buttons = element('div', 'portal-action-buttons');
      const cancel = element('button', 'portal-button', 'Cancel'), confirm = element('button', 'portal-button portal-button-danger', label);
      cancel.type = confirm.type = 'button';
      cancel.addEventListener('click', () => dialog.close());
      confirm.addEventListener('click', () => dialog.close('confirmed'));
      buttons.append(cancel, confirm); dialog.append(heading, element('p', '', message), buttons); app.append(dialog);
      dialog.addEventListener('close', () => { const confirmed = dialog.returnValue === 'confirmed'; dialog.remove(); resolve(confirmed); }, { once: true });
      dialog.showModal(); cancel.focus();
    });
  }
  function applyOwnerView() {
    const owner = user?.role === 'owner';
    app.dataset.ownerView = owner ? ownerView : 'conversations';
    $('[data-portal-owner-mobile-nav]').hidden = !owner;
    $('[data-portal-inquiries]').hidden = !owner || ownerView !== 'inquiries';
    $('[data-portal-storage]').hidden = !owner || ownerView !== 'storage';
    $('[data-portal-sidebar]').hidden = !owner || ownerView !== 'conversations';
    $('[data-portal-chat]').hidden = owner && ownerView !== 'conversations';
    syncSidebar();
    for (const button of $$('[data-portal-owner-view]')) button.setAttribute('aria-pressed', String(button.dataset.portalOwnerView === ownerView));
  }
  async function setOwnerView(view) {
    if (user?.role !== 'owner' || !['conversations', 'inquiries', 'storage'].includes(view)) return;
    if (sending || uploading) { liveStatus.textContent = 'Please wait for the current send or upload to finish.'; return; }
    messageSearch.reset(); ownerView = view; resources.hidden = true; app.dataset.resourcesOpen = 'false';
    $('[data-portal-resources-toggle]').setAttribute('aria-expanded', 'false');
    closeAvailability(); applyOwnerView();
    if (view === 'inquiries') await loadInquiries();
    else if (view === 'storage') await loadStorage();
    else if (conversationId) await fetchMessages().catch(error => { liveStatus.textContent = readableError(error); });
  }
  for (const button of $$('[data-portal-owner-view]')) button.addEventListener('click', () => setOwnerView(button.dataset.portalOwnerView));
  function updateInquiryCounts(counts = {}) {
    for (const target of $$('[data-portal-inquiry-count]')) target.textContent = String(counts[target.dataset.portalInquiryCount] || 0);
    const badge = $('[data-portal-inquiry-badge]'), count = Number(counts.new || 0);
    badge.textContent = count > 99 ? '99+' : String(count); badge.hidden = !count;
    badge.parentElement.setAttribute('aria-label', 'Contact inquiries' + (count ? ', ' + count + ' new' : ''));
  }
  function renderInquiryList() {
    const target = $('[data-portal-inquiry-list]');
    if (!inquiries.length) { showEmpty(target, 'No ' + (inquiryFilter === 'all' ? '' : inquiryFilter + ' ') + 'inquiries', 'Messages from the contact form will appear here.'); return; }
    const fragment = document.createDocumentFragment();
    for (const inquiry of inquiries) {
      const button = element('button', 'portal-inquiry-card'); button.type = 'button';
      button.setAttribute('aria-pressed', String(inquiry.id === selectedInquiry));
      button.dataset.inquiryId = inquiry.id;
      const line = element('span', 'portal-inquiry-card-heading');
      line.append(element('strong', '', inquiry.name), element('time', '', time(inquiry.createdAt)));
      button.append(line, element('span', 'portal-inquiry-meta', (inquiry.intent === 'role' ? 'Role' : 'Project') + ' · ' + inquiry.email), element('span', 'portal-inquiry-snippet', inquiry.message));
      button.addEventListener('click', () => { selectedInquiry = inquiry.id; renderInquiryList(); renderInquiryDetail(); $('[data-portal-inquiry-detail]').focus({ preventScroll: true }); });
      fragment.append(button);
    }
    target.replaceChildren(fragment);
  }
  function renderInquiryDetail() {
    const target = $('[data-portal-inquiry-detail]'), inquiry = inquiries.find(item => item.id === selectedInquiry);
    if (!inquiry) { showEmpty(target, 'Choose an inquiry', 'The sender’s details and message will appear here.'); return; }
    const header = element('div', 'portal-inquiry-detail-heading');
    const title = element('div'); title.append(element('span', 'portal-small-label', inquiry.intent === 'role' ? 'Remote role' : 'Project or contract'), element('h3', '', inquiry.name));
    header.append(title, element('span', 'portal-inquiry-state', inquiry.status));
    const details = element('dl', 'portal-inquiry-facts');
    for (const [label, value] of [['Email', inquiry.email], ['Company', inquiry.company], ['Timeline', inquiry.timeline], ['Received', new Date(inquiry.createdAt).toLocaleString()]]) {
      if (!value) continue;
      const group = element('div'); group.append(element('dt', '', label), element('dd', '', value)); details.append(group);
    }
    const message = element('p', 'portal-inquiry-message', inquiry.message), actions = element('div', 'portal-inquiry-actions');
    const reply = element('a', 'portal-button portal-button-primary', 'Reply by email');
    reply.href = 'mailto:' + encodeURIComponent(inquiry.email) + '?subject=' + encodeURIComponent('Re: Your ' + (inquiry.intent === 'role' ? 'role inquiry' : 'project inquiry'));
    actions.append(reply);
    for (const [status, label] of [['read', 'Mark read'], ['new', 'Mark new'], ['archived', 'Archive']]) {
      if (inquiry.status === status) continue;
      const button = element('button', 'portal-button', label); button.type = 'button'; button.disabled = inquiryBusy;
      button.addEventListener('click', () => updateInquiry(inquiry, status)); actions.append(button);
    }
    const remove = element('button', 'portal-text-button portal-delete-button', 'Delete inquiry'); remove.type = 'button'; remove.disabled = inquiryBusy;
    remove.addEventListener('click', () => deleteInquiry(inquiry));
    target.replaceChildren(header, details, message, actions, remove);
  }
  async function loadInquiries(append = false) {
    if (user?.role !== 'owner' || inquiryLoading) return;
    const version = sessionVersion, request = ++inquiryRequest, filter = inquiryFilter;
    inquiryLoading = true; const status = $('[data-portal-inquiry-status]'); status.textContent = 'Loading inquiries…';
    busy($('[data-portal-inquiry-refresh]'), true); busy($('[data-portal-inquiry-more]'), true);
    try {
      const result = await api('/inquiries?status=' + filter + (append && inquiryCursor ? '&cursor=' + encodeURIComponent(inquiryCursor) : ''));
      if (version !== sessionVersion || request !== inquiryRequest || user?.role !== 'owner') return;
      inquiries = append ? [...new Map([...inquiries, ...result.items].map(item => [item.id, item])).values()] : result.items;
      inquiryCursor = result.nextCursor; updateInquiryCounts(result.counts); lastInquiryRefresh = Date.now();
      $('[data-portal-inquiry-more]').hidden = !inquiryCursor;
      if (!inquiries.some(item => item.id === selectedInquiry)) selectedInquiry = inquiries[0]?.id || null;
      renderInquiryList(); renderInquiryDetail(); status.textContent = '';
    } catch (error) { if (version === sessionVersion) status.textContent = readableError(error); }
    finally { inquiryLoading = false; busy($('[data-portal-inquiry-refresh]'), false); busy($('[data-portal-inquiry-more]'), false); }
  }
  async function updateInquiry(inquiry, status) {
    if (user?.role !== 'owner' || inquiryBusy) return;
    const version = sessionVersion; inquiryBusy = true; renderInquiryDetail();
    try {
      await api('/inquiries/' + encodeURIComponent(inquiry.id) + '/status', { method: 'POST', body: { status } });
      if (version !== sessionVersion || user?.role !== 'owner') return;
      inquiryBusy = false; await loadInquiries();
    } catch (error) { if (version === sessionVersion) $('[data-portal-inquiry-status]').textContent = readableError(error); }
    finally { inquiryBusy = false; renderInquiryDetail(); }
  }
  async function deleteInquiry(inquiry) {
    if (user?.role !== 'owner' || inquiryBusy) return;
    const version = sessionVersion;
    if (!await confirmAction({ title: 'Delete this inquiry?', message: 'The sender’s contact details and message will be removed from the inquiry inbox. This cannot be undone.', label: 'Delete inquiry' }) || version !== sessionVersion) return;
    inquiryBusy = true; renderInquiryDetail();
    try {
      await api('/inquiries/' + encodeURIComponent(inquiry.id) + '/delete', { method: 'POST', body: { confirm: true } });
      if (version !== sessionVersion || user?.role !== 'owner') return;
      selectedInquiry = null; inquiryBusy = false; await loadInquiries();
    } catch (error) { if (version === sessionVersion) $('[data-portal-inquiry-status]').textContent = readableError(error); }
    finally { inquiryBusy = false; renderInquiryDetail(); }
  }
  for (const button of $$('[data-portal-inquiry-filter]')) button.addEventListener('click', async () => {
    if (inquiryLoading || inquiryBusy || user?.role !== 'owner') return;
    inquiryFilter = button.dataset.portalInquiryFilter; selectedInquiry = null; inquiryCursor = null;
    for (const item of $$('[data-portal-inquiry-filter]')) item.setAttribute('aria-pressed', String(item === button));
    await loadInquiries();
  });
  $('[data-portal-inquiry-more]').addEventListener('click', () => loadInquiries(true));
  $('[data-portal-inquiry-refresh]').addEventListener('click', () => loadInquiries());
  async function loadStorage() {
    if (user?.role !== 'owner' || storageLoading) return;
    const version = sessionVersion; storageLoading = true; const status = $('[data-portal-storage-status]'); status.textContent = 'Checking storage…';
    busy($('[data-portal-storage-refresh]'), true);
    try {
      const result = await api('/storage');
      if (version !== sessionVersion || user?.role !== 'owner') return;
      storageSummary = result.storage; lastStorageRefresh = Date.now();
      const delivery = result.notifications, counts = delivery?.counts || {};
      $('[data-portal-notification-summary]').textContent = delivery?.enabled
        ? 'Enabled · ' + ((counts.pending || 0) + (counts.retry || 0)) + ' queued · ' + (counts.processing || 0) + ' processing · ' + (counts.failed || 0) + ' failed. The background worker delivers queued alerts.'
        : 'Email alerts are disabled or awaiting SMTP and public URL configuration. Inquiries and messages are saved here.';
      const metrics = $('[data-portal-storage-metrics]'); metrics.replaceChildren();
      for (const [label, value, note] of [['Stored files', storageSummary.totalFiles, size(storageSummary.totalBytes)], ['Shared files', storageSummary.sharedFiles, size(storageSummary.sharedBytes)], ['Draft uploads', storageSummary.abandonedFiles, size(storageSummary.abandonedBytes)]]) {
        const card = element('article', 'portal-storage-metric'); card.append(element('span', '', label), element('strong', '', String(value)), element('span', '', note)); metrics.append(card);
      }
      $('[data-portal-storage-eligible]').textContent = storageSummary.cleanupEligibleFiles + ' eligible file(s) · ' + size(storageSummary.cleanupEligibleBytes) + ' can be freed.';
      $('[data-portal-storage-cleanup]').disabled = !storageSummary.cleanupEligibleFiles;
      status.textContent = '';
    } catch (error) { if (version === sessionVersion) status.textContent = readableError(error); }
    finally { storageLoading = false; busy($('[data-portal-storage-refresh]'), false); }
  }
  $('[data-portal-storage-refresh]').addEventListener('click', loadStorage);
  $('[data-portal-storage-cleanup]').addEventListener('click', async event => {
    if (user?.role !== 'owner' || !storageSummary?.cleanupEligibleFiles) return;
    const version = sessionVersion, button = event.currentTarget;
    if (!await confirmAction({ title: 'Clean up abandoned uploads?', message: 'Files that were never sent and were uploaded at least 24 hours ago will be permanently removed. Shared files and conversations are kept.', label: 'Clean up uploads' }) || version !== sessionVersion) return;
    busy(button, true);
    try {
      const result = await api('/storage/cleanup', { method: 'POST', body: { confirm: true } });
      if (version !== sessionVersion || user?.role !== 'owner') return;
      await loadStorage();
      $('[data-portal-storage-status]').textContent = 'Removed ' + result.deletedFiles + ' file(s), freeing ' + size(result.freedBytes) + '.' + (result.hasMore ? ' More eligible files remain; run cleanup again.' : '');
    } catch (error) { if (version === sessionVersion) $('[data-portal-storage-status]').textContent = readableError(error); }
    finally { busy(button, false); button.disabled = !storageSummary?.cleanupEligibleFiles; }
  });
  function renderConversations() {
    const container = $('[data-portal-conversations]');
    const query = $('[data-portal-search]').value.trim().toLowerCase();
    const filtered = conversations.filter(item => Boolean(item.archived) === (activeView === 'archived')
      && (!query || [item.client.name, item.client.email, item.lastMessage].join(' ').toLowerCase().includes(query)));
    $('[data-portal-active-count]').textContent = String(conversations.filter(item => !item.archived).length);
    if (!filtered.length) {
      showEmpty(container, query ? 'No matching conversations' : activeView === 'archived' ? 'No archived conversations' : 'Your inbox is clear',
        query ? 'Try another name or email.' : 'Verified client conversations will appear here.');
      return;
    }
    const focusId = document.activeElement?.dataset.conversationId;
    const fragment = document.createDocumentFragment();
    for (const item of filtered) {
      const button = element('button', 'portal-conversation');
      button.type = 'button'; button.dataset.conversationId = item.id;
      button.setAttribute('aria-pressed', String(item.id === conversationId));
      const initials = (item.client.name || item.client.email).split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
      const copy = element('span', 'portal-conversation-copy'), line = element('span', 'portal-conversation-line');
      line.append(element('strong', '', item.client.name || item.client.email), element('time', '', time(item.updatedAt)));
      const snippet = element('span', 'portal-conversation-snippet');
      snippet.append(element('span', '', item.lastMessage || 'New conversation'));
      if (item.unreadCount) { const count = element('span', 'portal-unread', String(item.unreadCount)); count.setAttribute('aria-label', item.unreadCount + ' unread messages'); snippet.append(count); }
      copy.append(line, snippet); button.append(element('span', 'portal-avatar-initial', initials), copy);
      button.addEventListener('click', () => selectConversation(item.id, true));
      fragment.append(button);
    }
    container.replaceChildren(fragment);
    if (focusId) [...container.querySelectorAll('button')].find(x => x.dataset.conversationId === focusId)?.focus({ preventScroll: true });
  }
  async function refreshConversations() {
    const version = sessionVersion;
    const result = await api('/conversations');
    if (version !== sessionVersion) return;
    conversations = result.conversations;
    if (user?.role === 'owner') renderConversations();
    const selected = conversations.find(x => x.id === conversationId);
    if (selected) {
      $('[data-portal-archive]').textContent = selected.archived ? 'Unarchive' : 'Archive';
      if (user?.role === 'owner') {
        $('[data-portal-chat-name]').textContent = selected.client.name || selected.client.email;
        $('[data-portal-chat-subtitle]').textContent = selected.client.email;
      }
    }
  }
  function fileLink(file, className) {
    const anchor = element('a', className);
    anchor.href = '/api/portal/files/' + encodeURIComponent(file.id);
    anchor.download = file.name;
    const copy = element('span', '', file.name);
    copy.append(element('small', '', size(file.size) + ' · ' + (file.mimeType?.split('/').at(-1) || 'File')));
    anchor.append(copy);
    anchor.addEventListener('click', async event => {
      event.preventDefault(); const version = sessionVersion;
      anchor.setAttribute('aria-busy', 'true');
      try {
        const response = await authenticatedRequest('/files/' + encodeURIComponent(file.id));
        if (!response.ok) throw new Error('This file could not be downloaded. Please try again.');
        const blob = await response.blob();
        if (version !== sessionVersion || !user) return;
        if (!blob.size || blob.size > 5 * 1024 * 1024) throw new Error('The file could not be downloaded.');
        const url = URL.createObjectURL(blob), download = document.createElement('a');
        download.href = url; download.download = file.name; document.body.append(download); download.click(); download.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch (error) { liveStatus.textContent = readableError(error); }
      finally { anchor.removeAttribute('aria-busy'); }
    });
    return anchor;
  }
  function attachment(file, className) {
    const group = element('div', 'portal-file-wrapper');
    group.append(fileLink(file, className));
    if (['image/png', 'image/jpeg', 'image/webp'].includes(file.mimeType)) {
      const preview = element('button', 'portal-text-button portal-image-preview', 'Preview image');
      preview.type = 'button';
      preview.addEventListener('click', async () => {
        busy(preview, true);
        let imageURL;
        const version = selectionVersion;
        try {
          const response = await authenticatedRequest('/files/' + encodeURIComponent(file.id));
          if (!response.ok || response.headers.get('content-type') !== file.mimeType) throw new Error('The image could not be opened. Please try again.');
          const blob = await response.blob();
          if (version !== selectionVersion || !user) return;
          if (!blob.size || blob.size > 5 * 1024 * 1024) throw new Error('This image is too large to preview.');
          imageURL = URL.createObjectURL(blob);
          const dialog = element('dialog', 'portal-image-dialog');
          const heading = element('h2', '', file.name); heading.id = 'portal-image-title';
          dialog.setAttribute('aria-labelledby', heading.id);
          const close = element('button', 'portal-button', 'Close preview'); close.type = 'button';
          close.addEventListener('click', () => dialog.close());
          const image = element('img', ''); image.src = imageURL; image.alt = file.name;
          dialog.append(heading, image, close); app.append(dialog);
          dialog.addEventListener('close', () => { URL.revokeObjectURL(imageURL); dialog.remove(); }, { once: true });
          dialog.showModal();
        } catch (error) { if (imageURL) URL.revokeObjectURL(imageURL); liveStatus.textContent = readableError(error); }
        finally { busy(preview, false); }
      });
      group.append(preview);
    }
    if (file.canDelete || user?.role === 'owner') {
      const remove = element('button', 'portal-text-button portal-delete-button', 'Delete file');
      remove.type = 'button'; remove.addEventListener('click', () => deleteUploadedFile(file)); group.append(remove);
    }
    return group;
  }
  async function deleteUploadedFile(file, draft = false) {
    if (!user || sending || uploading || deletingFiles.has(file.id)) return;
    const version = sessionVersion, selection = selectionVersion, selected = conversationId;
    if (!draft && !await confirmAction({ title: 'Delete this file?', message: 'This permanently removes the file and its attachment from this conversation. Downloaded copies are unaffected.', label: 'Delete file' })) return;
    if (version !== sessionVersion || !user) return;
    deletingFiles.add(file.id); liveStatus.textContent = 'Removing file…';
    try {
      const result = await api('/files/' + encodeURIComponent(file.id) + '/delete', { method: 'POST', body: { confirm: true } });
      if (!result.ok || version !== sessionVersion || selection !== selectionVersion) return;
      pendingFiles = pendingFiles.filter(item => item.id !== file.id); pendingSend = null;
      store(draftKey('portal-files:', selected), pendingFiles); store(draftKey('portal-outbox:', selected), null); renderPendingFiles();
      for (const item of messages.values()) {
        const before = item.attachments?.length || 0;
        item.attachments = (item.attachments || []).filter(attachment => attachment.id !== file.id);
        item.removedAttachmentCount = (item.removedAttachmentCount || 0) + before - item.attachments.length;
      }
      lastRender = ''; renderMessages();
      if (!resources.hidden) await refreshResources();
      else await refreshFileCount();
      liveStatus.textContent = 'File removed.';
    } catch (error) {
      if (version !== sessionVersion) return;
      if (draft && error.status === 404) {
        pendingFiles = pendingFiles.filter(item => item.id !== file.id); store(draftKey('portal-files:', selected), pendingFiles); renderPendingFiles();
      }
      liveStatus.textContent = readableError(error);
    } finally { deletingFiles.delete(file.id); }
  }
  function renderMessages(forceBottom = false, preservePosition = false) {
    const ordered = [...messages.values()].sort(compareMessages);
    const signature = ordered.map(item => item.id + ':' + (item.attachments || []).map(file => file.id).join('.') + ':' + (item.removedAttachmentCount || 0)).join(',') + String(hasEarlier);
    if (signature === lastRender) return;
    lastRender = signature;
    const oldTop = timeline.scrollTop, oldHeight = timeline.scrollHeight;
    const atBottom = oldHeight - oldTop - timeline.clientHeight < 100;
    const fragment = document.createDocumentFragment();
    if (hasEarlier) {
      const earlier = element('button', 'portal-text-button portal-load-earlier', 'Load earlier messages');
      earlier.type = 'button';
      earlier.addEventListener('click', () => fetchMessages('earlier').catch(error => { liveStatus.textContent = readableError(error); }));
      fragment.append(earlier);
    }
    if (!ordered.length) fragment.append(welcomeTemplate.cloneNode(true));
    for (const item of ordered) {
      const row = element('article', 'portal-message'); row.dataset.own = String(item.senderRole === user.role);
      row.append(element('span', 'portal-message-author', item.senderRole === 'owner' ? 'Ansar' : user.role === 'client' ? 'You' : $('[data-portal-chat-name]').textContent));
      const bubble = element('div', 'portal-message-bubble');
      if (item.body) { const body = element('p', 'portal-message-body'); linkText(body, item.body); bubble.append(body); }
      for (const file of item.attachments || []) bubble.append(attachment(file, 'portal-message-attachment'));
      if (item.removedAttachmentCount) bubble.append(element('p', 'portal-file-removed', 'An attachment was removed.'));
      const stamp = element('time', '', time(item.createdAt, true) + (item.senderRole === user.role ? ' · Sent' : ''));
      stamp.dateTime = item.createdAt; row.append(bubble, stamp); fragment.append(row);
    }
    timeline.replaceChildren(fragment);
    if (preservePosition) timeline.scrollTop = oldTop + timeline.scrollHeight - oldHeight;
    else if (forceBottom || atBottom) timeline.scrollTo({ top: timeline.scrollHeight, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    else timeline.scrollTop = oldTop;
  }
  async function markRead() {
    if (!conversationId || !receiveCursor || receiveCursor === lastReadCursor || document.hidden) return;
    if ($('[data-message-search-dialog]').open) return;
    if (user?.role === 'owner' && matchMedia('(max-width: 900px)').matches && app.dataset.mobileThread !== 'true') return;
    const selected = conversationId, version = selectionVersion, cursor = receiveCursor;
    const result = await api('/conversations/' + selected + '/read', { method: 'POST', body: { cursor } });
    if (version !== selectionVersion || !user) return;
    lastReadCursor = cursor;
    const item = conversations.find(x => x.id === selected);
    if (item) item.unreadCount = result.unreadCount ?? item.unreadCount;
    if (user.role === 'owner') renderConversations();
  }
  async function fetchMessages(mode = 'new') {
    if (!conversationId || loadingVersion === selectionVersion) return;
    const selected = conversationId, version = selectionVersion;
    loadingVersion = version;
    try {
      // Forward pages are oldest-first. Drain a bounded batch so a returning
      // tab catches up without skipping messages or blocking the composer.
      for (let page = 0; page < 5; page++) {
        const query = mode === 'earlier' && earliestCursor ? '&before=' + encodeURIComponent(earliestCursor)
          : mode === 'new' && receiveCursor ? '&after=' + encodeURIComponent(receiveCursor) : '';
        const result = await api('/conversations/' + selected + '/messages?limit=100' + query);
        if (version !== selectionVersion || selected !== conversationId || !user) return;
        for (const item of result.messages) messages.set(item.id, item);
        if (mode !== 'earlier') {
          // Only received pages advance this watermark. A POST acknowledgment
          // cannot prove that intervening incoming messages have been seen.
          receiveCursor = result.nextCursor || messageCursor(result.messages.at(-1)) || receiveCursor;
        }
        if (mode !== 'new' || !earliestCursor) { hasEarlier = result.hasMore; earliestCursor = result.cursor; }
        renderMessages(mode === 'initial', mode === 'earlier');
        if (mode !== 'earlier') await markRead();
        if (mode !== 'new' || !result.hasMore || !result.messages.length) break;
      }
      if (resources.hidden === false && Date.now() - lastResourceRefresh > 8000) await refreshResources();
    } finally {
      if (loadingVersion === version) loadingVersion = null;
    }
  }
  async function selectConversation(selected, fromClick = false) {
    if (sending || uploading) { liveStatus.textContent = 'Please wait for the current send or upload to finish.'; return; }
    if (conversationId) store(draftKey('portal-compose:', conversationId), messageInput.value);
    messageSearch.reset();
    projectWorkspace.reset();
    selectionVersion += 1; conversationId = selected; messages = new Map();
    fileCountRequest += 1; lastFileCountRefresh = 0; displayFileCount(null);
    app.dataset.threadState = 'selected';
    $('[data-portal-resources-toggle]').hidden = false;
    for (const button of $$('[data-portal-message-search-toggle]')) button.hidden = false;
    $('[data-portal-chat-avatar]').hidden = false;
    $('[data-portal-files]').replaceChildren(); $('[data-portal-links]').replaceChildren();
    pendingFiles = stored(draftKey('portal-files:', selected)) || [];
    pendingSend = stored(draftKey('portal-outbox:', selected));
    lastRender = ''; receiveCursor = null; lastReadCursor = null; earliestCursor = null; hasEarlier = false;
    messageInput.value = stored(draftKey('portal-compose:', selected)) || '';
    messageForm.hidden = false; messageInput.disabled = false; $('[data-portal-send]').disabled = false;
    resizeComposer();
    app.dataset.mobileThread = String(fromClick);
    $('[data-portal-mobile-back]').hidden = user.role !== 'owner';
    $('[data-portal-archive]').hidden = user.role !== 'owner';
    liveStatus.textContent = ''; timeline.replaceChildren(element('p', 'portal-empty', 'Loading your conversation…'));
    renderPendingFiles();
    const item = conversations.find(x => x.id === selected);
    if (user.role === 'owner' && item) {
      $('[data-portal-chat-avatar]').removeAttribute('role'); $('[data-portal-chat-avatar]').removeAttribute('aria-label');
      $('[data-portal-chat-name]').textContent = item.client.name || item.client.email;
      $('[data-portal-chat-subtitle]').textContent = item.client.email;
      const initials = (item.client.name || item.client.email).split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase();
      $('[data-portal-chat-avatar]').replaceChildren(element('span', 'portal-avatar-initial', initials));
      $('[data-portal-archive]').textContent = item.archived ? 'Unarchive' : 'Archive';
      renderConversations();
    }
    try {
      await fetchMessages('initial');
      await projectWorkspace.load({ force: true }); caseContext.refresh();
      if (selected !== conversationId || !user) return;
      if (deliveredOutgoing(pendingSend, [...messages.values()])
        && outgoingMessage(pendingSend, selected, messageInput.value.trim(), pendingFiles.map(file => file.id), () => null) === pendingSend) {
        clearAcknowledgedDraft(selected);
      }
      if (!resources.hidden) await refreshResources();
      else await refreshFileCount();
    }
    catch (error) { liveStatus.textContent = readableError(error); }
  }
  async function openWorkspace(session) {
    sessionVersion += 1; user = session.user;
    const requestedView = new URL(location.href).searchParams.get('view');
    ownerView = user.role === 'owner' && ['inquiries', 'storage'].includes(requestedView) ? requestedView : 'conversations';
    app.dataset.authenticated = 'true'; app.dataset.role = user.role;
    app.dataset.threadState = 'empty'; conversationId = null;
    app.dataset.resourcesOpen = 'false'; app.dataset.mobileThread = 'false';
    resources.hidden = true;
    $('[data-portal-resources-toggle]').hidden = true;
    for (const button of $$('[data-portal-message-search-toggle]')) button.hidden = true;
    $('[data-portal-resources-toggle]').setAttribute('aria-expanded', 'false');
    $('[data-portal-chat-avatar]').hidden = true;
    messageForm.hidden = true;
    entry.hidden = true; workspace.hidden = false; $('[data-portal-loading]').hidden = true;
    window.scrollTo({ top: 0, behavior: 'instant' });
    $('[data-portal-bottom-note]').hidden = false; $('[data-portal-sidebar]').hidden = user.role !== 'owner';
    for (const item of $$('[data-portal-self-email]')) item.textContent = user.email;
    for (const item of $$('[data-portal-self-name]')) { item.textContent = user.name || ''; item.hidden = !user.name; }
    for (const item of $$('[data-portal-self-initial]')) item.textContent = (user.name || user.email).charAt(0).toUpperCase();
    for (const menu of ownerAccountMenus) menu.querySelector('summary').setAttribute('aria-label', 'Account options for ' + (user.name ? user.name + ', ' : '') + user.email);
    let savedCollapsed = false;
    if (user.role === 'owner') { try { savedCollapsed = localStorage.getItem('ansar-owner-sidebar-collapsed:' + user.id) === 'true'; } catch {} }
    setSidebarCollapsed(savedCollapsed, false);
    $('[data-portal-client-logout]').hidden = user.role === 'owner';
    $('[data-portal-account-menu] [data-portal-account-open]').hidden = user.role === 'owner';
    $('[data-portal-archive]').hidden = true;
    $('[data-portal-mobile-back]').hidden = user.role !== 'owner';
    applyAvailability(session.availability || availability);
    try {
      await refreshConversations();
      if (user.role === 'client') {
        $('[data-portal-chat-avatar]').replaceChildren(...[...initialAvatar.childNodes].map(node => node.cloneNode(true)));
        $('[data-portal-chat-name]').textContent = 'Muhammad Ansar';
        $('[data-portal-chat-subtitle]').textContent = 'Your private project conversation';
        applyAvailability(availability);
        const selected = session.conversationId || conversations[0]?.id;
        if (!selected) throw new Error('Your conversation could not be opened. Please refresh the page.');
        await selectConversation(selected);
        const draft = stored(loginDraftKey);
        const draftAction = entryDraftAction(draft, user.email, messageInput.value, [...messages.values()]);
        if (draftAction === 'clear') store(loginDraftKey, null);
        if (draftAction === 'send') {
          messageInput.value = draft.draft;
          resizeComposer();
          pendingSend = { id: draft.clientMessageId || crypto.randomUUID(), body: draft.draft.trim(), attachmentIds: [], conversationId };
          await sendMessage();
        }
      } else if (conversations.some(item => !item.archived)) {
        await selectConversation(conversations.find(item => !item.archived).id);
      } else {
        messageForm.hidden = true;
        $('[data-portal-chat-avatar]').hidden = true;
        $('[data-portal-chat-name]').textContent = 'Client workspace';
        $('[data-portal-chat-subtitle]').textContent = 'A clear space for every project.';
        timeline.replaceChildren(ownerEmptyTemplate.content.cloneNode(true));
        if (conversations.length) timeline.querySelector('p').textContent = 'Your conversations are archived. Open Archived in the inbox to pick up where you left off.';
      }
    } catch (error) { liveStatus.textContent = readableError(error); }
    applyOwnerView();
    if (user?.role === 'owner') loadInquiries().catch(() => {});
    if (user?.role === 'owner' && ownerView === 'storage') loadStorage().catch(() => {});
    lastHeartbeat = 0;
  }
  function renderPendingFiles() {
    const target = $('[data-portal-pending-files]'); target.replaceChildren(); target.hidden = pendingFiles.length === 0;
    for (const file of pendingFiles) {
      const badge = element('span', 'portal-pending-file');
      badge.append(element('span', '', file.name + ' · ' + size(file.size)));
      const remove = element('button', '', '×'); remove.type = 'button'; remove.disabled = sending || uploading;
      remove.setAttribute('aria-label', 'Remove ' + file.name);
      remove.addEventListener('click', () => deleteUploadedFile(file, true));
      badge.append(remove); target.append(badge);
    }
  }
  function clearAcknowledgedDraft(selected) {
    messageInput.value = '';
    resizeComposer();
    for (const prefix of ['portal-compose:', 'portal-outbox:', 'portal-files:']) store(draftKey(prefix, selected), null);
    if (stored(loginDraftKey)?.email === user.email) store(loginDraftKey, null);
    pendingFiles = []; pendingSend = null; renderPendingFiles();
  }
  async function sendMessage() {
    if (!user || !conversationId || sending || uploading) return;
    const body = messageInput.value.trim(), ids = pendingFiles.map(file => file.id);
    if (!body && !ids.length) { liveStatus.textContent = 'Write a message or attach a file.'; messageInput.focus(); return; }
    if (body.length > 4000) { liveStatus.textContent = 'Keep your message under 4,000 characters.'; return; }
    const selected = conversationId, version = selectionVersion;
    pendingSend = outgoingMessage(pendingSend, selected, body, ids, () => crypto.randomUUID());
    // Keep the retry ID before the request. If a connection drops after the
    // database commit, reloading and retrying still acknowledges the same send.
    store(draftKey('portal-outbox:', selected), pendingSend);
    store(draftKey('portal-compose:', selected), messageInput.value);
    sending = true; busy($('[data-portal-send]'), true); messageInput.disabled = true;
    $('[data-portal-file-input]').disabled = true; renderPendingFiles(); liveStatus.textContent = 'Sending your message…';
    try {
      const result = await api('/conversations/' + selected + '/messages', { method: 'POST', body: { body, attachmentIds: ids, clientMessageId: pendingSend.id } });
      if (version !== selectionVersion || !user) return;
      messages.set(result.message.id, result.message);
      clearAcknowledgedDraft(selected);
      renderMessages(true); liveStatus.textContent = '';
      await refreshConversations().catch(() => {});
      if (!resources.hidden) await refreshResources().catch(() => {});
      else await refreshFileCount().catch(() => {});
    } catch (error) { liveStatus.textContent = readableError(error) + ' You can retry with Send message.'; }
    finally { sending = false; busy($('[data-portal-send]'), false); messageInput.disabled = false; $('[data-portal-file-input]').disabled = false; renderPendingFiles(); }
  }
  messageInput.required = false;
  messageInput.maxLength = 4000;
  if (firstMessage) firstMessage.maxLength = 4000;
  $('#portal-availability-note').maxLength = 180;
  messageForm.addEventListener('submit', event => { event.preventDefault(); sendMessage(); });
  messageInput.addEventListener('input', () => {
    resizeComposer();
    if (conversationId) store(draftKey('portal-compose:', conversationId), messageInput.value);
  });
  let composerWidth = 0;
  new ResizeObserver(entries => {
    const width = entries[0]?.contentRect.width || 0;
    if (width === composerWidth) return;
    composerWidth = width; resizeComposer();
  }).observe(messageForm);
  messageInput.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); sendMessage(); }
  });
  function fileData(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader(); reader.onerror = () => reject(new Error('The file could not be read.'));
      reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.readAsDataURL(file);
    });
  }
  $('[data-portal-file-input]').addEventListener('change', async event => {
    const files = [...event.target.files]; event.target.value = '';
    if (!conversationId || uploading || sending || !files.length) return;
    if (files.length + pendingFiles.length > 5) { liveStatus.textContent = 'Attach up to five files per message.'; return; }
    if (files.some(file => !file.size || file.size > 5 * 1024 * 1024)) { liveStatus.textContent = 'Choose nonempty files of up to 5 MB each.'; return; }
    uploading = true; event.target.disabled = true; busy($('[data-portal-send]'), true);
    const selected = conversationId, version = selectionVersion;
    try {
      for (let index = 0; index < files.length; index++) {
        const file = files[index]; liveStatus.textContent = 'Uploading ' + file.name + ' (' + (index + 1) + ' of ' + files.length + ')…';
        const result = await api('/conversations/' + selected + '/files', { method: 'POST', timeout: 30000, body: { name: file.name, type: file.type, data: await fileData(file) } });
        if (version !== selectionVersion || !user) return;
        pendingFiles.push(result.file); store(draftKey('portal-files:', selected), pendingFiles); renderPendingFiles();
      }
      liveStatus.textContent = 'Files are ready. Send your message to share them.';
    } catch (error) { liveStatus.textContent = readableError(error); }
    finally { uploading = false; event.target.disabled = false; busy($('[data-portal-send]'), false); renderPendingFiles(); }
  });

  async function refreshResources() {
    if (!conversationId) return;
    const selected = conversationId, version = selectionVersion;
    const result = await api('/conversations/' + selected + '/resources');
    if (version !== selectionVersion || !user) return;
    lastResourceRefresh = Date.now();
    fileCountRequest += 1; displayFileCount(result.fileCount); lastFileCountRefresh = Date.now();
    const files = $('[data-portal-files]'), links = $('[data-portal-links]');
    files.replaceChildren(); links.replaceChildren();
    // A complete resource list also refreshes attachments removed by the other
    // participant. A capped list cannot establish that an older file is gone.
    if (result.files.length < 500) {
      const available = new Set(result.files.map(file => file.id));
      for (const message of messages.values()) {
        const before = message.attachments?.length || 0;
        message.attachments = (message.attachments || []).filter(file => available.has(file.id));
        message.removedAttachmentCount = (message.removedAttachmentCount || 0) + before - message.attachments.length;
      }
      renderMessages();
    }
    if (!result.files.length) showEmpty(files, 'Files will appear here', 'Documents and images shared in this conversation stay together.');
    for (const file of result.files) files.append(attachment(file, 'portal-resource-item'));
    const unique = new Map(result.links.filter(item => safeURL(item.url)).map(item => [item.url, item]));
    if (!unique.size) showEmpty(links, 'Useful links, in one place', 'Website links shared in messages will appear here.');
    for (const item of unique.values()) {
      const url = safeURL(item.url), link = element('a', 'portal-resource-item');
      link.href = url.href; link.target = '_blank'; link.rel = 'noopener noreferrer';
      link.append(element('span', '', url.hostname), element('small', '', url.href)); links.append(link);
    }
  }
  function toggleResources(open) {
    if (open && !conversationId) return;
    resources.hidden = !open; app.dataset.resourcesOpen = String(open);
    $('[data-portal-resources-toggle]').setAttribute('aria-expanded', String(open));
    if (open) { refreshResources().catch(error => { liveStatus.textContent = readableError(error); }); $('[data-portal-resources-close]').focus(); }
    else $('[data-portal-resources-toggle]').focus();
  }
  $('[data-portal-resources-toggle]').addEventListener('click', () => toggleResources(resources.hidden));
  $('[data-portal-resources-close]').addEventListener('click', () => toggleResources(false));
  for (const button of $$('[data-portal-resource-tab]')) {
    button.addEventListener('click', () => {
      const selected = button.dataset.portalResourceTab;
      for (const tab of $$('[data-portal-resource-tab]')) { const active = tab === button; tab.setAttribute('aria-selected', String(active)); tab.tabIndex = active ? 0 : -1; }
      $('[data-portal-files]').hidden = selected !== 'files'; $('[data-portal-links]').hidden = selected !== 'links';
    });
    button.addEventListener('keydown', event => {
      if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        const tabs = $$('[data-portal-resource-tab]');
        const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs.at(-1) : tabs.find(x => x !== button);
        next.click(); next.focus();
      }
    });
  }
  $('[data-portal-search]').addEventListener('input', renderConversations);
  for (const button of $$('[data-portal-inbox-filter]')) button.addEventListener('click', () => {
    activeView = button.dataset.portalInboxFilter;
    for (const sibling of $$('[data-portal-inbox-filter]')) sibling.setAttribute('aria-pressed', String(sibling === button));
    renderConversations();
  });
  $('[data-portal-mobile-back]').addEventListener('click', () => { app.dataset.mobileThread = 'false'; });
  $('[data-portal-archive]').addEventListener('click', async event => {
    if (!conversationId || user?.role !== 'owner') return;
    const selected = conversations.find(x => x.id === conversationId); busy(event.currentTarget, true);
    try { await api('/conversations/' + conversationId + '/archive', { method: 'POST', body: { archived: !selected?.archived } }); await refreshConversations(); }
    catch (error) { liveStatus.textContent = readableError(error); }
    finally { busy($('[data-portal-archive]'), false); }
  });
  function closeAvailability() {
    if (availabilityDialog.open) availabilityDialog.close();
    availabilityToggle.setAttribute('aria-expanded', 'false');
  }
  availabilityToggle.addEventListener('click', () => {
    if (user?.role !== 'owner') return;
    if (availabilityDialog.open) { closeAvailability(); return; }
    closeOwnerAccounts();
    $('#portal-availability-choice').value = availability.status || 'away';
    $('#portal-availability-note').value = availability.message || '';
    $('[data-portal-settings-status]').textContent = '';
    availabilityDialog.showModal();
    availabilityToggle.setAttribute('aria-expanded', 'true');
    $('#portal-availability-choice').focus();
  });
  $('[data-portal-settings-close]').addEventListener('click', closeAvailability);
  availabilityDialog.addEventListener('close', () => availabilityToggle.setAttribute('aria-expanded', 'false'));
  $('[data-portal-availability-form]').addEventListener('submit', async event => {
    event.preventDefault(); if (user?.role !== 'owner') return;
    const version = sessionVersion, status = $('[data-portal-settings-status]'), button = event.target.querySelector('button[type="submit"]');
    busy(button, true); status.textContent = '';
    try {
      const result = await api('/availability', { method: 'PUT', body: { status: $('#portal-availability-choice').value, message: $('#portal-availability-note').value } });
      if (version !== sessionVersion || user?.role !== 'owner') return;
      applyAvailability(result.availability); status.textContent = 'Availability updated.'; lastHeartbeat = Date.now();
    } catch (error) { if (version === sessionVersion) status.textContent = readableError(error); }
    finally { busy(button, false); }
  });
  function openAccount(forLogout = false) {
    if (!user) return;
    logoutAfterPassword = forLogout; passwordForm.reset();
    for (const menu of $$('[data-portal-account-menu]')) menu.open = false;
    closeOwnerAccounts();
    $('[data-portal-password-status]').textContent = '';
    $('[data-portal-account-email]').textContent = user.email;
    $('#portal-account-title').textContent = user.hasPassword ? 'Change password' : 'Add a password';
    $('[data-portal-account-description]').textContent = user.hasPassword
      ? 'Choose a new password. Other signed-in sessions will be signed out.'
      : 'Your conversation is already saved. Add a password for easier sign-in next time, or return with an email code.';
    $('[data-portal-current-password-field]').hidden = !user.hasPassword;
    $('#portal-current-password').disabled = !user.hasPassword;
    $('#portal-current-password').required = Boolean(user.hasPassword);
    $('[data-portal-signout-without-password]').hidden = !forLogout;
    accountDialog.showModal();
    (user.hasPassword ? $('#portal-current-password') : $('#portal-new-password')).focus();
  }
  for (const button of $$('[data-portal-account-open]')) button.addEventListener('click', () => openAccount());
  $('[data-portal-account-close]').addEventListener('click', () => accountDialog.close());
  accountDialog.addEventListener('close', () => { passwordForm.reset(); logoutAfterPassword = false; });
  $('[data-portal-signout-without-password]').addEventListener('click', () => { accountDialog.close(); logout(true); });
  passwordForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!user || passwordSaving || !passwordForm.reportValidity()) return;
    const password = $('#portal-new-password').value, status = $('[data-portal-password-status]');
    if (password !== $('#portal-confirm-password').value) { status.textContent = 'The passwords do not match.'; return; }
    if (password.length < 8 || !/\p{L}/u.test(password) || !/\p{Nd}/u.test(password) || !/[^\p{L}\p{N}\s]/u.test(password)
      || /[\u0000-\u001f\u007f-\u009f]/u.test(password)) {
      status.textContent = 'Use at least 8 characters with a letter, a number, and a symbol. No control characters.'; return;
    }
    if (new TextEncoder().encode(password).length > 72) { status.textContent = 'Choose a password within 72 UTF-8 bytes. Some characters use more than one byte.'; return; }
    const button = $('[data-portal-password-save]'); passwordSaving = true; busy(button, true); status.textContent = '';
    try {
      const result = await api('/auth/password', { method: 'POST', body: { password,
        ...(user.hasPassword ? { currentPassword: $('#portal-current-password').value } : {}) } });
      user = result.user; const shouldLogout = logoutAfterPassword;
      passwordForm.reset(); status.textContent = 'Password saved. Other sessions have been signed out.';
      if (shouldLogout) { accountDialog.close(); await logout(true, 'Password saved. You can sign in with it next time.'); }
      else { $('#portal-account-title').textContent = 'Password saved'; $('[data-portal-current-password-field]').hidden = false;
        $('#portal-current-password').disabled = false; $('#portal-current-password').required = true; }
    } catch (error) { status.textContent = readableError(error); }
    finally { passwordSaving = false; busy(button, false); }
  });
  async function logout(skipPasswordPrompt = false, message = '') {
    if (user?.role === 'client' && !user.hasPassword && !skipPasswordPrompt) { openAccount(true); return; }
    if (signingOut) return;
    signingOut = true; liveStatus.textContent = 'Signing out…';
    for (const button of $$('[data-portal-owner-logout], [data-portal-logout], [data-portal-client-logout]')) busy(button, true);
    try { await api('/auth/logout', { method: 'POST', body: {} }); }
    catch (error) { liveStatus.textContent = 'Sign out could not be confirmed. Please try again. ' + readableError(error); return; }
    finally {
      signingOut = false; for (const button of $$('[data-portal-owner-logout], [data-portal-logout], [data-portal-client-logout]')) busy(button, false);
    }
    for (const item of conversations) {
      for (const prefix of ['portal-compose:', 'portal-outbox:', 'portal-files:']) store(draftKey(prefix, item.id), null);
    }
    const briefDraftsCleared = projectWorkspace.clearPrivateDrafts();
    store(loginDraftKey, null); store(challengeKey, null);
    emailForm.reset(); codeForm.reset(); messageInput.value = '';
    authMode = 'password'; showEntry(message || (briefDraftsCleared ? '' : 'Signed out. Browser draft cleanup could not be confirmed; clear this site’s browser data on a shared device.')); emailInput.focus();
  }
  for (const button of $$('[data-portal-owner-logout], [data-portal-logout], [data-portal-client-logout]')) button.addEventListener('click', () => logout());
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (app.querySelector('dialog[open]')) return; // Native dialogs handle Escape without closing underlying panes.
    if (!resources.hidden) toggleResources(false);
  });
  async function poll() {
    if (polling || signingOut || document.hidden) return;
    polling = true;
    try {
      if (user) {
        const status = await api('/availability'); applyAvailability(status.availability);
        await refreshConversations();
        if (conversationId && (user.role !== 'owner' || ownerView === 'conversations')) {
          await fetchMessages(); await projectWorkspace.load();
          if (Date.now() - lastFileCountRefresh > 15000) await refreshFileCount();
        }
        if (user.role === 'owner' && Date.now() - lastInquiryRefresh > 15000) await loadInquiries();
        if (user.role === 'owner' && ownerView === 'storage' && Date.now() - lastStorageRefresh > 30000) await loadStorage();
        if (user?.role === 'owner' && Date.now() - lastHeartbeat > 60000) { await api('/presence', { method: 'POST', body: {} }); lastHeartbeat = Date.now(); }
        if (liveStatus.textContent === 'Reconnecting… Your draft is saved in this tab.') liveStatus.textContent = '';
      } else {
        const status = await api('/availability'); applyAvailability(status.availability);
        authAvailable = status.authAvailable; passwordAvailable = status.passwordAvailable;
        if (!requestingCode && !loginPending && codeForm.hidden) setAuthMode(authMode);
      }
    } catch (error) {
      if (error.status === 401 && user) { showEntry('Your session has ended. Sign in to continue.'); }
      else if (user) liveStatus.textContent = 'Reconnecting… Your draft is saved in this tab.';
    } finally { polling = false; }
  }
  const pollTimer = setInterval(poll, 5000);
  const countdownTimer = setInterval(updateCountdown, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
  window.addEventListener('pageshow', event => { if (event.persisted) boot(); });
  async function boot() {
    try {
      let session = await rawApi('/session');
      if (!session.authenticated) {
        try { session = await renewSession(); } catch (error) { if (error.status !== 401) throw error; }
      }
      authAvailable = session.authAvailable; passwordAvailable = session.passwordAvailable; applyAvailability(session.availability);
      if (session.authenticated) await openWorkspace(session);
      else showEntry();
    } catch (error) { authAvailable = false; passwordAvailable = false; showEntry('The workspace is temporarily unavailable. You can still use the contact form.'); }
  }
  const messageSearch = createMessageSearch({ app, api, getUser: () => user, getConversationId: () => conversationId,
    getPeerName: () => $('[data-portal-chat-name]').textContent, renderFileLink: file => fileLink(file, 'portal-search-file') });
  const projectWorkspace = createProjectWorkspace({ app, api, getUser: () => user, getConversationId: () => conversationId, onError: error => { liveStatus.textContent = readableError(error); } });
  const caseContext = mountPortalContext({ app, getUser: () => user, getConversationId: () => conversationId, onAttachReference: (slug, label) => projectWorkspace.setReference(slug, label) });
  boot();
}
