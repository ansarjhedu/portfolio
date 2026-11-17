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

function filterWork(category, animate = false) {
  const selectedCategory = category.trim().toLowerCase();
  for (const button of filterButtons) {
    const buttonCategory = (button.dataset.workFilter ?? 'all').trim().toLowerCase();
    button.setAttribute('aria-pressed', String(buttonCategory === selectedCategory));
  }
  let visibleCount = 0;
  for (const card of workCards) {
    const categories = (card.dataset.category ?? '').split(',').map((value) => value.trim().toLowerCase());
    const visible = selectedCategory === 'all' || categories.includes(selectedCategory);
    card.hidden = !visible;
    if (visible) {
      if (animate) animateEntrance(card, Math.min(visibleCount * 45, 180));
      visibleCount += 1;
    }
  }
  if (workCount) workCount.textContent = `${visibleCount} ${visibleCount === 1 ? 'project' : 'projects'}`;
  if (emptyWork) emptyWork.hidden = visibleCount !== 0;
  requestScrollUpdate();
}

if (filterButtons.length) {
  const initialFilter = filterButtons.find((button) => button.getAttribute('aria-pressed') === 'true');
  filterWork(initialFilter?.dataset.workFilter ?? 'all');
  for (const button of filterButtons) {
    button.addEventListener('click', () => filterWork(button.dataset.workFilter ?? 'all', true));
  }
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
  const preview = document.querySelector('[data-message-preview]');
  const status = document.querySelector('[data-form-status]');
  const copyButton = document.querySelector('[data-copy-draft]');
  const submitButton = contactForm.querySelector('[data-contact-submit]');
  const submitLabel = contactForm.querySelector('[data-submit-label]');
  const recipient = contactForm.dataset.email?.trim() ?? '';
  let draft = '';

  if (new URLSearchParams(location.search).get('intent') === 'role') {
    const roleInput = contactForm.querySelector('input[name="intent"][value="role"]');
    if (roleInput) roleInput.checked = true;
  }
  if (submitLabel) submitLabel.textContent = recipient ? 'Open email app' : 'Preview inquiry';

  function announce(message) {
    if (status) status.textContent = message;
  }

  function invalidateDraft() {
    if (!draft) return;
    draft = '';
    if (preview) {
      preview.textContent = '';
      preview.hidden = true;
    }
    if (copyButton) {
      copyButton.disabled = true;
      copyButton.hidden = true;
    }
    announce('Your inquiry has changed. Preview it again to prepare an updated draft.');
  }

  contactForm.addEventListener('input', invalidateDraft);
  contactForm.addEventListener('change', invalidateDraft);
  contactForm.addEventListener('reset', invalidateDraft);

  contactForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!contactForm.reportValidity()) return;

    const fields = new FormData(contactForm);
    const name = String(fields.get('name') ?? '').trim();
    const email = String(fields.get('email') ?? '').trim();
    const company = String(fields.get('company') ?? '').trim();
    const timeline = String(fields.get('timeline') ?? '').trim();
    const message = String(fields.get('message') ?? '').trim();
    const isRole = fields.get('intent') === 'role';
    const subject = `${isRole ? 'Remote role inquiry' : 'Project inquiry'} from ${name}`;
    const body = [
      `Name: ${name}`,
      `Email: ${email}`,
      company ? `Company: ${company}` : '',
      timeline ? `Timeline: ${timeline}` : '',
      '',
      message,
    ].filter((line, index) => line || index >= 4).join('\n');
    draft = `Subject: ${subject}\n\n${body}`;

    if (preview) {
      preview.textContent = draft;
      preview.hidden = false;
    }
    if (copyButton) {
      copyButton.hidden = false;
      copyButton.disabled = false;
    }

    if (recipient) {
      announce('Your draft is ready. Opening your email app. Send the message there to complete your inquiry.');
      window.location.href = `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    } else {
      announce('Your draft is ready to preview or copy. Sending will be available when a contact email is configured.');
    }
  });

  if (copyButton) {
    copyButton.type = 'button';
    copyButton.addEventListener('click', async () => {
      if (!draft) {
        announce('Preview your inquiry first to create a draft.');
        return;
      }
      try {
        await navigator.clipboard.writeText(draft);
        announce('Draft copied to clipboard.');
      } catch {
        if (!preview) {
          announce('Clipboard access is unavailable. Preview your inquiry to copy its text.');
          return;
        }
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(preview);
        selection?.removeAllRanges();
        selection?.addRange(range);
        announce('Draft selected. Use your browser’s Copy command to copy the text.');
      }
    });
  }
  if (submitButton) submitButton.disabled = false;
}

for (const button of document.querySelectorAll('[data-print-resume]')) {
  button.type = 'button';
  button.addEventListener('click', () => window.print());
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
