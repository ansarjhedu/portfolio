import { site } from './data/site.mjs';

export function h(value = '') {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

const paths = {
  'arrow-up-right': '<path d="M7 17 17 7M7 7h10v10"/>',
  'arrow-right': '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  'arrow-left': '<path d="M19 12H5m6-6-6 6 6 6"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon: '<path d="M20.7 13.2A9 9 0 0 1 10.8 3.3 9 9 0 1 0 20.7 13.2Z"/>',
  'file-text': '<path d="M14 2H5v20h14V7Z"/><path d="M14 2v6h5M8 12h8M8 16h6"/>',
  'code-xml': '<path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/>',
  layers: '<path d="m12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
  'shopping-bag': '<path d="M5 7h14l2 14H3Z"/><path d="M8 7V6a4 4 0 0 1 8 0v1"/>',
  store: '<path d="M3 9 5 3h14l2 6M4 10v11h16V10M9 21v-7h6v7"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/>',
  'layout-template': '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 9v12"/>',
  smartphone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 18h4"/>',
  'graduation-cap': '<path d="m2 9 10-6 10 6-10 6ZM6 12v6a12 12 0 0 0 12 0v-6m4-3v8"/>',
  briefcase: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V3h8v4M3 12a22 22 0 0 0 18 0M12 11v4"/>',
  'message-square': '<path d="M21 15a3 3 0 0 1-3 3H8l-5 4V5a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
  print: '<path d="M7 7V2h10v5M7 17H3V8h18v9h-4M7 14h10v8H7Z"/>',
  github: '<path d="M9 19c-4 1-4-2-6-2m12 5v-4a3.5 3.5 0 0 0-1-3c3 0 6-1 6-6a5 5 0 0 0-1-3 4 4 0 0 0 0-3s-1 0-3 1a12 12 0 0 0-6 0C8 3 7 3 7 3a4 4 0 0 0 0 3 5 5 0 0 0-1 3c0 5 3 6 6 6a3.5 3.5 0 0 0-1 3v4"/>',
};

export function icon(name = 'arrow-up-right') {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths['arrow-up-right']}</svg>`;
}

export function buttonLink(href, label, { primary = false, iconName = 'arrow-up-right' } = {}) {
  return `<a class="button${primary ? ' button-primary' : ''}" href="${h(href)}">${h(label)}${iconName ? icon(iconName) : ''}</a>`;
}

export function projectCard(project, { featured = false } = {}) {
  return `<article class="project-card${featured ? ' project-card-featured' : ''}" data-work-card data-category="${h(project.category)}">
    <a class="project-card-link" href="/work/${h(project.slug)}/">
      <div class="project-visual"><img src="${h(project.image)}" alt="${h(project.imageAlt)}" width="1200" height="820" loading="lazy" decoding="async"></div>
      <div class="project-card-body"><span class="project-category">${h(project.category)}</span><h3>${h(project.title)}${icon()}</h3><p>${h(project.summary)}</p><span class="project-stack">${h(project.stack.slice(0, 3).join(' · '))}</span></div>
    </a>
  </article>`;
}

export function serviceCard(service) {
  return `<article class="service-card"><span class="service-icon">${icon(service.icon)}</span><h3>${h(service.shortTitle || service.title)}</h3><p>${h(service.summary)}</p><a class="text-link" href="/services/${h(service.slug)}/">Explore the service${icon()}</a></article>`;
}

export function layout(page, origin) {
  const title = `${page.title} | ${site.name}`;
  const canonical = origin ? new URL(page.path, origin).href : '';
  const routeActive = path => path === '/' ? page.path === '/' : page.path.startsWith(path);
  const links = [
    { label: 'Work', path: '/work/', hash: 'work' },
    { label: 'About', path: '/about/', hash: 'experience' },
    { label: 'Services', path: '/services/', hash: 'services' },
    { label: 'Contact', path: '/contact/', hash: 'contact' },
  ];
  const navLinks = links.map(link => `<a href="${page.path === '/' ? '#' + link.hash : link.path}"${page.path === '/' ? ' data-section-link' : ''}${routeActive(link.path) ? ' aria-current="page"' : ''}>${link.label}</a>`).join('');
  const socials = [
    site.githubUrl && `<a href="${h(site.githubUrl)}" target="_blank" rel="noopener noreferrer">GitHub${icon()}</a>`,
    site.linkedinUrl && `<a href="${h(site.linkedinUrl)}" target="_blank" rel="noopener noreferrer">LinkedIn${icon()}</a>`,
  ].filter(Boolean).join('');
  const robots = site.isPlaceholder || page.path === '/404.html' ? 'noindex, follow' : 'index, follow';
  const schema = !site.isPlaceholder && canonical ? {
    '@context': 'https://schema.org', '@type': page.path === '/about/' ? 'ProfilePage' : 'WebPage',
    name: title, url: canonical, description: page.description,
    ...(page.path === '/about/' ? { mainEntity: { '@type': 'Person', name: site.name, jobTitle: site.role, url: origin, sameAs: [site.githubUrl, site.linkedinUrl].filter(Boolean) } } : {}),
  } : null;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark">
<title>${h(title)}</title><meta name="description" content="${h(page.description)}"><meta name="robots" content="${robots}">
${canonical ? `<link rel="canonical" href="${h(canonical)}"><meta property="og:url" content="${h(canonical)}">` : ''}
<meta property="og:type" content="website"><meta property="og:title" content="${h(title)}"><meta property="og:description" content="${h(page.description)}"><meta property="og:site_name" content="${h(site.name)}"><meta name="twitter:card" content="summary_large_image">
${origin ? `<meta property="og:image" content="${h(new URL('/assets/social-preview.png', origin).href)}"><meta name="twitter:image" content="${h(new URL('/assets/social-preview.png', origin).href)}">` : ''}
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400..700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/styles.css">
<script>try{const t=localStorage.getItem('portfolio-theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t}catch{}</script>
${schema ? `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>` : ''}
<script type="module" src="/assets/client.js"></script></head>
<body><a class="skip-link" href="#main">Skip to content</a><div class="scroll-progress" data-scroll-progress aria-hidden="true"></div>
<header class="site-header" data-header><div class="container header-inner"><a class="brand" href="/" aria-label="${h(site.name)} home"><span class="brand-mark" aria-hidden="true">${icon('code-xml')}</span><span>${h(site.name)}<span class="brand-dot">.</span></span></a>
<nav class="desktop-nav" aria-label="Main navigation">${navLinks}</nav><div class="header-actions"><button class="icon-button theme-toggle" type="button" data-theme-toggle aria-label="Switch color theme">${icon('sun')}<span class="sr-only" data-theme-label>Switch color theme</span></button><a class="header-contact" href="/contact/">Let’s talk${icon()}</a><button class="menu-toggle" type="button" data-menu-toggle aria-expanded="false" aria-controls="mobile-navigation"><span>Menu</span>${icon('menu')}</button></div></div>
<div class="mobile-navigation" id="mobile-navigation" data-mobile-navigation data-open="false" inert><div><nav class="container" aria-label="Mobile navigation">${navLinks}<a href="${h(site.resumeUrl || '/resume/')}">Résumé${icon('file-text')}</a></nav></div></div></header>
<main id="main">${page.content}</main>
<footer class="site-footer"><div class="container"><div class="footer-main"><a class="brand" href="/">${h(site.name)}<span class="brand-dot">.</span></a><p>Thoughtful software. Clear communication.</p><div class="footer-socials">${socials || `<a href="/contact/">Get in touch${icon()}</a>`}</div></div><div class="footer-bottom"><span>© ${new Date().getFullYear()} ${h(site.name)}</span><nav aria-label="Footer navigation"><a href="/work/">Work</a><a href="/about/">About</a><a href="${h(site.resumeUrl || '/resume/')}">Résumé</a></nav>${site.isPlaceholder ? '<span class="draft-label">Portfolio draft · Example projects</span>' : ''}</div></div></footer></body></html>`;
}
