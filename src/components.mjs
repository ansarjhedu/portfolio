import { projects, site } from './data/site.mjs';
import { clientPortalEnabled } from './data/features.mjs';
import { caseStudy } from './data/case-studies.mjs';
import { layout as studioLayout } from './studio/layout.mjs';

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
  'chevron-left': '<path d="m15 6-6 6 6 6"/>',
  'chevron-right': '<path d="m9 6 6 6-6 6"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon: '<path d="M20.7 13.2A9 9 0 0 1 10.8 3.3 9 9 0 1 0 20.7 13.2Z"/>',
  'file-text': '<path d="M14 2H5v20h14V7Z"/><path d="M14 2v6h5M8 12h8M8 16h6"/>',
  'code-xml': '<path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8m-4-4v4"/>',
  devices: '<path d="M13 17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2M6 21h6m-3-4v4"/><rect x="15" y="9" width="7" height="13" rx="1.5"/><path d="M18 19h1"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 4 18 4 18 0V5M3 12c0 4 18 4 18 0"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5M7 11h7m-7-3h5"/>',
  sliders: '<path d="M4 3v7m0 4v7M12 3v11m0 4v3M20 3v3m0 4v11M1 10h6m2 8h6m2-12h6"/>',
  package: '<path d="m12 3 9 5v9l-9 5-9-5V8Zm-9 5 9 5 9-5M12 13v9M7.5 5.5l9 5"/>',
  lock: '<rect x="5" y="10" width="14" height="12" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4M12 15v3"/>',
  megaphone: '<path d="m3 10 14-5v14L3 14Zm14-5V3m0 16v2M5 15l2 6h4l-2-5M21 9v6"/>',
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
  const brand = { github: 'GitHub', gmail: 'Gmail', linkedin: 'LinkedIn', shopify: 'Shopify', wordpress: 'WordPress' }[name];
  if (brand) return technologyIcon(brand);
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths['arrow-up-right']}</svg>`;
}

export function buttonLink(href, label, { primary = false, iconName = 'arrow-up-right', download = false } = {}) {
  return `<a class="button${primary ? ' button-primary' : ''}" href="${h(href)}"${download ? ' download' : ''}>${h(label)}${iconName ? icon(iconName) : ''}</a>`;
}

const technologyIcons = {
  GitHub: ['github'],
  Gmail: ['gmail', '#bd3930'],
  LinkedIn: ['linkedin', '#0a66c2'],
  React: ['react', '#187a94'],
  'Next.js': ['nextdotjs'],
  MongoDB: ['mongodb', '#166f41'],
  'Node.js': ['nodedotjs', '#2e7036'],
  Express: ['express'],
  TypeScript: ['typescript', '#2369aa'],
  JavaScript: ['javascript', '#796200'],
  'Tailwind CSS': ['tailwindcss', '#087c91'],
  WordPress: ['wordpress', '#176d90'],
  Shopify: ['shopify', '#527622'],
  Vite: ['vite', '#6042bb'],
  'Socket.IO': ['socketdotio'],
  'Chrome Extensions': ['googlechrome', '#247245'],
  Android: ['android', '#287a49'],
  Kotlin: ['kotlin', '#7253b3'],
  'Jetpack Compose': ['jetpackcompose', '#357646'],
  Firebase: ['firebase', '#a65b08'],
  'Cloud Firestore': ['firebase', '#a65b08'],
  FastAPI: ['fastapi', '#087f73'],
  Go: ['go', '#087e99'],
  NestJS: ['nestjs', '#bd254a'],
  PostgreSQL: ['postgresql', '#32648c'],
  Python: ['python', '#3475a4'],
  Rust: ['rust'],
  SQLite: ['sqlite', '#2676a0'],
  Tauri: ['tauri', '#936a12'],
  PySide6: ['qt', '#347b37'],
  PWA: ['pwa', '#6443a8'],
};

export function technologyIcon(name) {
  const match = technologyIcons[name];
  if (!match) {
    const concept = {
      'Custom code': 'code-xml', 'CMS development': 'layout-template',
      'Theme customization': 'sliders', 'Theme templates': 'layout-template',
      'Page metafields': 'layers', 'Product variants': 'sliders',
      'Content architecture': 'layers', 'Editorial publishing': 'file-text',
      'Technical SEO': 'search', 'On-page SEO': 'search',
      'Display advertising': 'megaphone', 'Mobile apps': 'smartphone',
      'Desktop apps': 'monitor', PyInstaller: 'package', SQLCipher: 'lock',
    }[name];
    return concept ? icon(concept) : '';
  }
  const [slug, color] = match;
  return `<span class="tech-logo" aria-hidden="true" style="--logo:url('/assets/tech/${slug}.svg')${color ? `;--logo-color:${color}` : ''}"></span>`;
}

export function socialLinks({ includeGmail = true } = {}) {
  const items = [
    site.githubUrl && ['GitHub', site.githubUrl, 'GitHub profile'],
    site.linkedinUrl && ['LinkedIn', site.linkedinUrl, 'LinkedIn profile'],
    includeGmail && site.email && ['Gmail', `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(site.email)}`, 'Contact me in Gmail'],
  ].filter(Boolean);
  return items.length ? `<nav class="social-links" aria-label="Social profiles and contact">${items.map(([name, url, label]) => `<a class="social-link" href="${h(url)}" target="_blank" rel="noopener noreferrer" aria-label="${h(label)} (opens in a new tab)" title="${h(label)}">${technologyIcon(name)}</a>`).join('')}</nav>` : '';
}

export function serviceIcon(service) {
  const brand = { 'wordpress-development': 'WordPress', 'shopify-development': 'Shopify' }[service.slug];
  return brand ? technologyIcon(brand) : icon(service.slug === 'application-development' ? 'devices' : 'code-xml');
}

export function categoryIcon(category) {
  const brand = { WordPress: 'WordPress', Shopify: 'Shopify', 'Browser extensions': 'Chrome Extensions', 'Mobile apps': 'Android' }[category];
  if (brand) return technologyIcon(brand);
  return icon(({ SaaS: 'layers', 'Desktop apps': 'monitor', 'Content, SEO & Monetization': 'file-text' })[category] || 'code-xml');
}

export function projectImage(project, { eager = false } = {}) {
  const { alt, size } = caseStudy(project.slug);
  return `<img src="/assets/photo/${h(project.slug)}-s.webp" srcset="/assets/photo/${h(project.slug)}-s.webp 768w, /assets/photo/${h(project.slug)}.webp 1536w" sizes="(max-width:800px) 92vw, 560px" alt="${h(alt)}" width="${size[0]}" height="${size[1]}" ${eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>`;
}

export function projectCard(project, { featured = false } = {}) {
  return `<article class="project-card${featured ? ' project-card-featured' : ''}" data-work-card data-category="${h(project.category)}">
    <a class="project-card-link" href="/work/${h(project.slug)}/">
      <div class="project-visual">${projectImage(project)}<ul class="project-banner-stack" aria-label="Selected technologies">${project.stack.slice(0, 3).map(name => `<li title="${h(name)}">${technologyIcon(name)}<span class="sr-only">${h(name)}</span></li>`).join('')}</ul></div>
      <div class="project-card-body"><span class="project-category">${categoryIcon(project.category)}${h(project.category)}</span><h3>${h(project.name)}${icon()}</h3><p>${h(project.summary)}</p>${featured && project.imageCaption ? `<p class="project-media-note">${h(project.imageCaption)}</p>` : ''}</div>
    </a>
  </article>`;
}

export function serviceCard(service) {
  return `<article class="service-card">
    <div class="service-card-header"><span class="service-icon">${serviceIcon(service)}</span>${service.badge ? `<span class="service-badge">${h(service.badge)}</span>` : ''}</div>
    <h3>${h(service.shortTitle || service.title)}</h3><p>${h(service.summary)}</p><div class="service-card-actions"><a class="text-link" href="/services/${h(service.slug)}/">Explore the service${icon()}</a>${service.resumeUrl ? `<a class="text-link service-resume-link" href="${h(service.resumeUrl)}" download>${icon('download')}<span>Download ${h(service.resumeLabel)} résumé (PDF)</span></a>` : ''}</div>
  </article>`;
}

export function layout(page, origin) {
  // The private portal keeps its own frame; every public page uses the new one.
  if (!page.portal) return studioLayout(page, origin);
  const title = `${page.title} | ${site.name}`;
  const canonical = origin ? new URL(page.path, origin).href : '';
  const shareProject = page.project || projects.find(project => project.featured);
  const shareAsset = page.path === '/about/' ? site.portrait : shareProject && { src: shareProject.image, alt: shareProject.imageAlt };
  const shareImage = origin && shareAsset ? new URL(shareAsset.src, origin).href : '';
  const routeActive = path => path === '/' ? page.path === '/' : page.path.startsWith(path);
  const links = [
    { label: 'Work', path: '/work/', hash: 'work' },
    { label: 'About', path: '/about/', hash: 'experience' },
    { label: 'Services', path: '/services/', hash: 'services' },
    { label: 'Contact', path: '/contact/', hash: 'contact' },
  ];
  const navLinks = links.map(link => `<a href="${page.path === '/' ? '#' + link.hash : link.path}"${page.path === '/' ? ' data-section-link' : ''}${routeActive(link.path) ? ' aria-current="page"' : ''}>${link.label}</a>`).join('');
  const socials = socialLinks();
  const robots = page.noindex ? 'noindex, nofollow' : site.isPlaceholder || page.path === '/404.html' || page.redirectTo ? 'noindex, follow' : 'index, follow';
  const schema = !site.isPlaceholder && canonical ? {
    '@context': 'https://schema.org', '@type': page.path === '/about/' ? 'ProfilePage' : 'WebPage',
    name: title, url: canonical, description: page.description,
    ...(page.path === '/about/' ? { mainEntity: { '@type': 'Person', name: site.name, jobTitle: site.role, url: origin, image: new URL(site.portrait.src, origin).href, sameAs: [site.githubUrl, site.linkedinUrl].filter(Boolean) } } : {}),
  } : null;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark">
<title>${h(title)}</title><meta name="description" content="${h(page.description)}"><meta name="robots" content="${robots}">
${canonical ? `<link rel="canonical" href="${h(page.redirectTo ? new URL(page.redirectTo, origin).href : canonical)}"><meta property="og:url" content="${h(canonical)}">` : ''}
${page.redirectTo ? `<meta http-equiv="refresh" content="0;url=${h(page.redirectTo)}">` : ''}
<meta property="og:type" content="website"><meta property="og:title" content="${h(title)}"><meta property="og:description" content="${h(page.description)}"><meta property="og:site_name" content="${h(site.name)}"><meta name="twitter:card" content="summary_large_image">
${shareImage ? `<meta property="og:image" content="${h(shareImage)}"><meta property="og:image:alt" content="${h(shareAsset.alt)}"><meta name="twitter:image" content="${h(shareImage)}">` : ''}
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400..700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/styles.css">
${page.portal ? '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;450;500;550;600;650;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/portal.css"><link rel="stylesheet" href="/assets/portal-themes.css"><script type="module" src="/assets/portal-client.js"></script>' : ''}
<script>try{const t=localStorage.getItem('portfolio-theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t}catch{}</script>
${schema ? `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>` : ''}
<script type="module" src="/assets/client.js"></script></head>
<body${page.portal ? ' class="portal-page"' : ''}><a class="skip-link" href="#main">Skip to content</a><div class="scroll-progress" data-scroll-progress aria-hidden="true"></div>
<header class="site-header" data-header><div class="container header-inner"><a class="brand" href="/" aria-label="${h(site.name)} home"><span class="brand-mark" aria-hidden="true">${icon('code-xml')}</span><span>${h(site.name)}</span></a>
<nav class="desktop-nav" aria-label="Main navigation">${navLinks}</nav><div class="header-actions"><button class="icon-button theme-toggle" type="button" data-theme-toggle aria-label="Switch color theme">${icon('sun')}<span class="sr-only" data-theme-label>Switch color theme</span></button><a class="header-contact" href="${clientPortalEnabled ? '/portal/' : '/contact/'}">Let’s talk${icon()}</a><button class="menu-toggle" type="button" data-menu-toggle aria-expanded="false" aria-controls="mobile-navigation"><span>Menu</span>${icon('menu')}</button></div></div>
<div class="mobile-navigation" id="mobile-navigation" data-mobile-navigation data-open="false" inert><div><nav class="container" aria-label="Mobile navigation">${navLinks}${clientPortalEnabled ? `<a href="/portal/">Client space${icon('message-square')}</a>` : ''}<a href="${h(site.resumeUrl || '/resume/')}">Résumé${icon('file-text')}</a></nav></div></div></header>
<main id="main">${page.content}</main>
<footer class="site-footer"><div class="container"><div class="footer-main"><a class="brand" href="/">${h(site.name)}</a><div class="footer-socials">${socials || `<a href="/contact/">Get in touch${icon()}</a>`}</div></div><div class="footer-bottom"><span>© ${new Date().getFullYear()} ${h(site.name)}</span><nav aria-label="Footer navigation"><a href="/privacy/">Privacy</a><a href="/work/">Work</a><a href="/about/">About</a><a href="${h(site.resumeUrl || '/resume/')}">Résumé</a></nav></div></div></footer></body></html>`;
}
