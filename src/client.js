const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const activeAnimations = new Set();

function animateEntrance(element, delay = 0) {
  if (motionPreference.matches || typeof element.animate !== 'function') return;
  const animation = element.animate(
    [
      { opacity: 0.5, transform: 'translateY(10px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ],
    { duration: 360, delay, easing: 'cubic-bezier(.2,.65,.3,1)' },
  );
  activeAnimations.add(animation);
  animation.finished.then(
    () => activeAnimations.delete(animation),
    () => activeAnimations.delete(animation),
  );
}

motionPreference.addEventListener('change', () => {
  if (motionPreference.matches) {
    for (const animation of activeAnimations) animation.cancel();
    activeAnimations.clear();
  }
});

const menuToggle = document.querySelector('[data-menu-toggle]');
const mobileNavigation = document.querySelector('[data-mobile-navigation]');

if (menuToggle && mobileNavigation) {
  function setMenuOpen(open, restoreFocus = false) {
    menuToggle.setAttribute('aria-expanded', String(open));
    mobileNavigation.dataset.open = String(open);
    mobileNavigation.inert = !open;
    if (restoreFocus) menuToggle.focus();
  }

  setMenuOpen(false);
  menuToggle.addEventListener('click', () => {
    setMenuOpen(menuToggle.getAttribute('aria-expanded') !== 'true');
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
      setMenuOpen(false, true);
    }
  });

  document.addEventListener('click', (event) => {
    if (!mobileNavigation.contains(event.target) && !menuToggle.contains(event.target)) {
      setMenuOpen(false);
    }
  });

  mobileNavigation.addEventListener('click', (event) => {
    if (event.target.closest('a[href]')) setMenuOpen(false);
  });

  window.addEventListener('resize', () => {
    if (getComputedStyle(menuToggle).display === 'none') setMenuOpen(false);
  }, { passive: true });
}

const header = document.querySelector('[data-header]');
const progress = document.querySelector('[data-scroll-progress]');
const sectionLinks = [...document.querySelectorAll('[data-section-link]')];
const homeSections = [...document.querySelectorAll('[data-home-section][id]')];
const linksBySection = new Map();

for (const link of sectionLinks) {
  const url = new URL(link.href, window.location.href);
  if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) continue;
  let sectionId;
  try {
    sectionId = decodeURIComponent(url.hash.slice(1));
  } catch {
    continue;
  }
  if (!homeSections.some((section) => section.id === sectionId)) continue;
  if (!linksBySection.has(sectionId)) linksBySection.set(sectionId, []);
  linksBySection.get(sectionId).push(link);
}

function markActiveSection(sectionId) {
  for (const [id, links] of linksBySection) {
    for (const link of links) {
      if (id === sectionId) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
}

let scrollFramePending = false;

function updateScrollState() {
  scrollFramePending = false;
  const scrollTop = Math.max(0, window.scrollY);
  if (header) header.dataset.scrolled = String(scrollTop > 12);
  if (progress) {
    const scrollDistance = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const fraction = scrollDistance > 0 ? Math.min(1, scrollTop / scrollDistance) : 0;
    progress.style.transform = `scaleX(${fraction})`;
  }

  if (homeSections.length) {
    const threshold = Math.max(100, (header?.getBoundingClientRect().height ?? 0) + 32);
    let activeSection = homeSections[0];
    for (const section of homeSections) {
      if (section.getBoundingClientRect().top <= threshold) activeSection = section;
    }
    const atBottom = scrollTop + document.documentElement.clientHeight >= document.documentElement.scrollHeight - 2;
    if (atBottom) activeSection = homeSections[homeSections.length - 1];
    markActiveSection(activeSection.id);
  }
}

function requestScrollUpdate() {
  if (scrollFramePending) return;
  scrollFramePending = true;
  window.requestAnimationFrame(updateScrollState);
}

window.addEventListener('scroll', requestScrollUpdate, { passive: true });
window.addEventListener('resize', requestScrollUpdate, { passive: true });
window.addEventListener('load', requestScrollUpdate, { once: true });
window.addEventListener('hashchange', requestScrollUpdate);
for (const [id, links] of linksBySection) {
  for (const link of links) link.addEventListener('click', () => markActiveSection(id));
}
updateScrollState();

const filterButtons = [...document.querySelectorAll('[data-work-filter]')];
const workCards = [...document.querySelectorAll('[data-work-card]')];
const workCount = document.querySelector('[data-work-count]');
const emptyWork = document.querySelector('[data-work-empty]');
const categoryDescriptions = document.querySelectorAll('[data-work-category-description]');
const filterTrack = document.querySelector('[data-filter-track]');
const filterPrevious = document.querySelector('[data-filter-previous]');
const filterNext = document.querySelector('[data-filter-next]');

function revealFilter(button) {
  if (!filterTrack || !button) return;
  const trackBounds = filterTrack.getBoundingClientRect();
  const buttonBounds = button.getBoundingClientRect();
  const distance = buttonBounds.left < trackBounds.left + 6
    ? buttonBounds.left - trackBounds.left - 6
    : buttonBounds.right > trackBounds.right - 6 ? buttonBounds.right - trackBounds.right + 6 : 0;
  if (distance) filterTrack.scrollBy({ left: distance, behavior: motionPreference.matches ? 'instant' : 'smooth' });
}

function filterWork(category, animate = false) {
  const selectedCategory = category.trim().toLowerCase();
  for (const button of filterButtons) {
    const buttonCategory = (button.dataset.workFilter ?? 'all').trim().toLowerCase();
    button.setAttribute('aria-pressed', String(buttonCategory === selectedCategory));
  }
  let visibleCount = 0;
  for (const card of workCards) {
    const cardCategory = (card.dataset.category ?? '').trim().toLowerCase();
    const visible = selectedCategory === 'all' || cardCategory === selectedCategory;
    card.hidden = !visible;
    if (visible) {
      if (animate) animateEntrance(card, Math.min(visibleCount * 45, 180));
      visibleCount += 1;
    }
  }
  if (workCount) workCount.textContent = `${visibleCount} ${visibleCount === 1 ? 'project' : 'projects'} shown${selectedCategory === 'all' ? '.' : ` for ${category}.`}`;
  if (emptyWork) emptyWork.hidden = visibleCount !== 0;
  for (const description of categoryDescriptions) {
    description.hidden = selectedCategory !== description.dataset.workCategoryDescription.toLowerCase();
  }
  for (const group of document.querySelectorAll('[data-work-group]')) {
    group.hidden = !group.querySelector('[data-work-card]:not([hidden])');
  }
  requestScrollUpdate();
}

if (filterButtons.length) {
  const initialFilter = filterButtons.find((button) => button.getAttribute('aria-pressed') === 'true');
  filterWork(initialFilter?.dataset.workFilter ?? 'all');
  for (const button of filterButtons) {
    button.addEventListener('click', () => {
      filterWork(button.dataset.workFilter ?? 'all', true);
      revealFilter(button);
    });
    button.addEventListener('focus', () => revealFilter(button));
    button.addEventListener('keydown', event => {
      const index = filterButtons.indexOf(button);
      const nextIndex = event.key === 'ArrowRight' ? Math.min(index + 1, filterButtons.length - 1)
        : event.key === 'ArrowLeft' ? Math.max(index - 1, 0)
        : event.key === 'Home' ? 0 : event.key === 'End' ? filterButtons.length - 1 : -1;
      if (nextIndex < 0) return;
      event.preventDefault();
      filterButtons[nextIndex].focus({ preventScroll: true });
    });
  }
}

if (filterTrack && filterPrevious && filterNext) {
  function updateFilterScroll() {
    const overflowing = filterTrack.scrollWidth - filterTrack.clientWidth > 2;
    filterPrevious.hidden = !overflowing;
    filterNext.hidden = !overflowing;
    filterPrevious.disabled = filterTrack.scrollLeft <= 2;
    filterNext.disabled = filterTrack.scrollLeft >= filterTrack.scrollWidth - filterTrack.clientWidth - 2;
  }
  for (const [button, direction] of [[filterPrevious, -1], [filterNext, 1]]) {
    button.addEventListener('click', () => filterTrack.scrollBy({
      left: direction * Math.max(160, filterTrack.clientWidth * .7),
      behavior: motionPreference.matches ? 'instant' : 'smooth',
    }));
  }
  filterTrack.addEventListener('scroll', updateFilterScroll, { passive: true });
  window.addEventListener('resize', updateFilterScroll, { passive: true });
  document.fonts?.ready.then(updateFilterScroll);
  updateFilterScroll();
}

const echoRoleTabs = document.querySelector('[data-echo-role-tabs]');
const echoRolePanels = [...document.querySelectorAll('[data-echo-role-panel]')];

if (echoRoleTabs && echoRolePanels.length) {
  const tabs = [...echoRoleTabs.querySelectorAll('[data-echo-role]')];

  function showEchoRole(id) {
    for (const tab of tabs) {
      const selected = tab.dataset.echoRole === id;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    for (const panel of echoRolePanels) panel.hidden = panel.id !== id;
    requestScrollUpdate();
  }

  function roleForHash() {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    return document.getElementById(id)?.closest('[data-echo-role-panel]');
  }

  function revealHashRole() {
    const panel = roleForHash();
    if (!panel) return;
    showEchoRole(panel.id);
    requestAnimationFrame(() => document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView());
  }

  for (const tab of tabs) {
    const panel = document.getElementById(tab.dataset.echoRole);
    panel?.setAttribute('role', 'tabpanel');
    panel?.setAttribute('aria-labelledby', tab.id);
    tab.addEventListener('click', () => {
      showEchoRole(tab.dataset.echoRole);
      history.replaceState(null, '', `#${tab.dataset.echoRole}`);
      animateEntrance(panel);
    });
    tab.addEventListener('keydown', (event) => {
      const index = tabs.indexOf(tab);
      const nextIndex = ({ ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 })[event.key];
      if (nextIndex === undefined) return;
      event.preventDefault();
      tabs[nextIndex].focus();
      tabs[nextIndex].click();
    });
  }

  echoRoleTabs.hidden = false;
  showEchoRole(roleForHash()?.id || echoRolePanels[0].id);
  window.addEventListener('hashchange', revealHashRole);
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    let target;
    try { target = document.getElementById(decodeURIComponent(link.hash.slice(1))); } catch { return; }
    const panel = target?.closest('[data-echo-role-panel]');
    if (panel) showEchoRole(panel.id);
  });
  if (roleForHash()) revealHashRole();
}

const themeButtons = [...document.querySelectorAll('[data-theme-toggle]')];
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
let chosenTheme;
try {
  const savedTheme = localStorage.getItem('portfolio-theme');
  if (savedTheme === 'light' || savedTheme === 'dark') chosenTheme = savedTheme;
} catch {
  // Theme switching still works when browser storage is unavailable.
}

function updateThemeButtons() {
  const theme = chosenTheme ?? document.documentElement.dataset.theme ?? (systemTheme.matches ? 'dark' : 'light');
  for (const button of themeButtons) {
    button.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`);
    button.setAttribute('aria-pressed', String(theme === 'dark'));
    const label = button.querySelector('[data-theme-label]');
    if (label) label.textContent = theme === 'dark' ? 'Dark' : 'Light';
  }
}

if (chosenTheme) document.documentElement.dataset.theme = chosenTheme;
for (const button of themeButtons) {
  button.addEventListener('click', () => {
    const current = chosenTheme ?? document.documentElement.dataset.theme ?? (systemTheme.matches ? 'dark' : 'light');
    chosenTheme = current === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = chosenTheme;
    try {
      localStorage.setItem('portfolio-theme', chosenTheme);
    } catch {
      // The selected theme remains active for this page.
    }
    updateThemeButtons();
  });
}
systemTheme.addEventListener('change', updateThemeButtons);
updateThemeButtons();

const contactForm = document.querySelector('[data-contact-form]');

if (contactForm) {
  const contactPanel = contactForm.closest('[data-contact-panel]');
  const successView = contactPanel.querySelector('[data-contact-success]');
  const successTitle = successView.querySelector('h2');
  const doneButton = successView.querySelector('[data-contact-done]');
  const status = contactForm.querySelector('[data-form-status]');
  const submitButton = contactForm.querySelector('[data-contact-submit]');
  const submitLabel = contactForm.querySelector('[data-submit-label]');
  const inputs = [...contactForm.querySelectorAll('input, textarea')];
  const endpoint = contactForm.dataset.endpoint;
  const initialIntent = new URLSearchParams(location.search).get('intent') === 'role' ? 'role' : 'project';
  let submitting = false;
  let submitted = false;

  function restoreIntent() {
    const input = contactForm.querySelector(`input[name="intent"][value="${initialIntent}"]`);
    if (input) input.checked = true;
  }
  restoreIntent();

  function announce(message, focus = false) {
    if (!status) return;
    status.textContent = message;
    if (focus) status.focus({ preventScroll: true });
  }

  function clearFieldError(input) {
    if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) return;
    input.setCustomValidity('');
    input.removeAttribute('aria-invalid');
    const error = document.getElementById(`contact-${input.name}-error`);
    if (error) error.textContent = '';
  }

  contactForm.addEventListener('input', event => clearFieldError(event.target));
  contactForm.addEventListener('change', event => clearFieldError(event.target));

  doneButton.addEventListener('click', () => {
    if (!submitted || submitting) return;
    contactForm.reset();
    inputs.forEach(clearFieldError);
    restoreIntent();
    announce('');
    submitted = false;
    successView.hidden = true;
    contactForm.hidden = false;
    contactPanel.dataset.state = 'idle';
    contactForm.elements.namedItem('name')?.focus();
    animateEntrance(contactForm);
  });

  contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitting || submitted || !contactForm.reportValidity()) return;

    const fields = new FormData(contactForm);
    const payload = Object.fromEntries(['intent', 'name', 'email', 'company', 'timeline', 'message', 'website'].map(name => [name, String(fields.get(name) ?? '').trim()]));
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    submitting = true;
    contactPanel.dataset.state = 'submitting';
    contactForm.setAttribute('aria-busy', 'true');
    inputs.forEach(input => { input.disabled = true; });
    if (submitButton) submitButton.disabled = true;
    if (submitLabel) submitLabel.textContent = 'Sending…';
    announce('Sending your inquiry…');
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const result = await response.json().catch(() => null);
      if (response.status !== 201 || result?.ok !== true) {
        for (const name of ['name', 'email', 'company', 'timeline', 'message']) {
          const message = result?.errors?.[name];
          const input = contactForm.elements.namedItem(name);
          const error = document.getElementById(`contact-${name}-error`);
          if (typeof message !== 'string' || !input) continue;
          input.setCustomValidity(message);
          input.setAttribute('aria-invalid', 'true');
          if (error) error.textContent = message;
        }
        announce(typeof result?.message === 'string' ? result.message : 'The form is temporarily unavailable. Please contact me by email or Gmail.', true);
        return;
      }
      submitted = true;
      announce('');
      contactForm.hidden = true;
      successView.hidden = false;
      contactPanel.dataset.state = 'success';
      successTitle.focus({ preventScroll: true });
      successView.scrollIntoView({ block: 'start', behavior: motionPreference.matches ? 'instant' : 'smooth' });
    } catch (error) {
      announce(error.name === 'AbortError' ? 'The request took too long. Your message is still here; please try again or contact me by email.' : 'The inquiry could not be confirmed. Your message is still here; please try again or contact me by email.', true);
    } finally {
      clearTimeout(timeout);
      submitting = false;
      if (!submitted) contactPanel.dataset.state = 'idle';
      contactForm.removeAttribute('aria-busy');
      inputs.forEach(input => { input.disabled = false; });
      if (submitButton) submitButton.disabled = false;
      if (submitLabel) submitLabel.textContent = 'Send inquiry';
    }
  });
  if (submitButton) submitButton.disabled = false;
}

const animatedDisclosures = new WeakSet();
for (const disclosure of document.querySelectorAll('details')) {
  disclosure.addEventListener('toggle', () => {
    if (!disclosure.open || animatedDisclosures.has(disclosure)) return;
    const body = disclosure.querySelector('.disclosure-body');
    if (body) animateEntrance(body);
    animatedDisclosures.add(disclosure);
    requestScrollUpdate();
  });
}

if ('IntersectionObserver' in window && !motionPreference.matches) {
  const revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      animateEntrance(entry.target);
      revealObserver.unobserve(entry.target);
    }
  }, { threshold: 0.12 });
  for (const element of document.querySelectorAll('[data-reveal]')) revealObserver.observe(element);
}

for (const tour of document.querySelectorAll('[data-project-tour]')) {
  const tabs = [...tour.querySelectorAll('[data-tour-step]')], panels = [...tour.querySelectorAll('[data-tour-panel]')];
  const previous = tour.querySelector('[data-tour-previous]'), next = tour.querySelector('[data-tour-next]');
  let selected = 0;
  function show(index, focus = false) {
    selected = Math.max(0, Math.min(tabs.length - 1, index));
    tabs.forEach((tab, position) => { const active = position === selected; tab.setAttribute('aria-selected', String(active)); tab.tabIndex = active ? 0 : -1; panels[position].hidden = !active; });
    previous.disabled = selected === 0; next.disabled = selected === tabs.length - 1;
    tour.querySelector('[data-tour-position]').textContent = 'Screen ' + (selected + 1) + ' of ' + tabs.length;
    if (focus) { tabs[selected].focus(); tabs[selected].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: motionPreference.matches ? 'instant' : 'smooth' }); }
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => show(index));
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      show(event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length, true);
    });
  });
  previous.addEventListener('click', () => show(selected - 1)); next.addEventListener('click', () => show(selected + 1));
}
