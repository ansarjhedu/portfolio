import { site } from '../data/site.mjs';
import { h, use } from './parts.mjs';
import { sprite } from './sprite.mjs';

const json = data => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

/** What search engines read about the page. Only added once the site has an address and is open to Google. */
function structuredData(page, url) {
  const person = { '@type': 'Person', '@id': url('/') + '#ansar', name: site.name, jobTitle: 'Web developer', url: url('/'), image: url(site.portrait.src), address: { '@type': 'PostalAddress', addressLocality: 'Lahore', addressCountry: 'PK' }, worksFor: { '@type': 'Organization', name: 'Encoders Studio' }, sameAs: [site.githubUrl, site.linkedinUrl].filter(Boolean) };
  const base = { '@context': 'https://schema.org' };
  const main = page.caseStudy ? { ...base, '@type': 'Article', headline: page.caseStudy.h1, description: page.description, image: url(page.share), url: url(page.path), author: { '@type': 'Person', name: site.name, url: url('/about/') } }
    : page.service ? { ...base, '@type': 'Service', name: page.service.title, description: page.description, url: url(page.path), provider: person, areaServed: 'Worldwide' }
    : ['/', '/about/'].includes(page.path) ? { ...base, '@type': 'ProfilePage', name: page.seoTitle, url: url(page.path), mainEntity: person }
    : { ...base, '@type': 'WebPage', name: page.title, description: page.description, url: url(page.path) };
  const trail = page.path.split('/').filter(Boolean);
  const names = { work: 'Case studies', services: 'Services' };
  const crumbs = trail.length ? { ...base, '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: url('/') }, ...trail.map((part, index) => ({ '@type': 'ListItem', position: index + 2, name: index === trail.length - 1 ? page.title : names[part] || part, item: url('/' + trail.slice(0, index + 1).join('/') + '/') }))] } : null;
  return json(main) + (crumbs ? json(crumbs) : '');
}

export function layout(page, origin) {
  const url = path => new URL(path, origin).href;
  const title = page.seoTitle || `${page.title} | ${site.name}`;
  const open = !site.isPlaceholder && !page.noindex && !page.redirectTo && page.path !== '/404.html';
  const home = page.path === '/';
  const share = page.share || '/assets/share/four-wheel-freedom.jpg';
  const links = [['Case studies', '/work/'], ['Services', home ? '#services' : '/services/'], ['About', '/about/'], ['Résumé', '/resume/']];
  const start = home ? '#start' : '/contact/';
  const parent = page.path.startsWith('/work/') && page.path !== '/work/' ? '/work/' : page.path.startsWith('/services/') && page.path !== '/services/' ? '/services/' : page.path === '/resume/' ? '/about/' : page.path === '/privacy/' ? '/' : '';
  const inTab = href => (href === '/' ? home || page.path === '/privacy/' : page.path.startsWith(href) || (href === '/about/' && page.path === '/resume/'));
  const tabs = [['Home', '/', 't-home'], ['Work', '/work/', 't-work'], ['Start', start, 't-chat'], ['Services', '/services/', 't-tools'], ['About', '/about/', 't-me']];
  const current = href => (href !== '/' && page.path.startsWith(href) ? ' aria-current="page"' : '');
  const link = ([label, href], className = '') => `<a${className ? ` class="${className}"` : ''} href="${href}"${current(href)}>${label}</a>`;
  return `<!doctype html>
<html lang="en" data-sky="dusk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#170a1a"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Ansar"><link rel="manifest" href="/manifest.json"><link rel="apple-touch-icon" href="/assets/app/icon-180.png">
<title>${h(title)}</title><meta name="description" content="${h(page.description)}"><meta name="robots" content="${open ? 'index, follow' : 'noindex, follow'}">
${origin ? `<link rel="canonical" href="${h(url(page.redirectTo || page.path))}"><meta property="og:url" content="${h(url(page.path))}"><meta property="og:image" content="${h(url(share))}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:image" content="${h(url(share))}">` : ''}
${page.redirectTo ? `<meta http-equiv="refresh" content="0;url=${h(page.redirectTo)}">` : ''}
<meta property="og:type" content="${page.caseStudy ? 'article' : 'website'}"><meta property="og:title" content="${h(title)}"><meta property="og:description" content="${h(page.description)}"><meta property="og:site_name" content="${h(site.name)}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geologica:wght@300..500&display=swap">
<script type="speculationrules">{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":"/downloads/*"}},{"not":{"href_matches":"/api/*"}}]},"eagerness":"moderate"}]}</script>
<script>addEventListener('pagereveal',e=>{const a=window.navigation?.activation;if(!e.viewTransition?.types||!a?.from?.url)return;const k=u=>{const p=new URL(u).pathname,i=['/work/','/contact/','/services/','/about/'].findIndex(t=>p.startsWith(t));return(p==='/resume/'?4:i+1)+(p.split('/').length>3||p==='/resume/'?.5:0)};if(k(a.entry.url)<k(a.from.url))e.viewTransition.types.add('back')});
try{const s=localStorage.sky;if(['dusk','night','dawn'].includes(s))document.documentElement.dataset.sky=s}catch{}</script>
<link rel="stylesheet" href="/assets/studio/shell.css">${page.studio ? '<link rel="stylesheet" href="/assets/studio/studio.css">' : '<link rel="stylesheet" href="/assets/styles.css"><link rel="stylesheet" href="/assets/studio/inner.css">'}
${origin && open ? structuredData(page, url) : ''}
<script type="module" src="/assets/studio/${home ? 'home' : 'site'}.js"></script>${page.studio ? '' : '<script type="module" src="/assets/client.js"></script>'}</head>
<body${home ? '' : ' class="page"'}>${sprite}<a class="skip-link" href="#main">Skip to content</a>
<div id="sky" aria-hidden="true"><div id="sun"></div><div id="flute"></div><div id="veil"></div></div>
<nav class="glass${parent ? ' sub' : ''}" aria-label="Main">${parent ? `<a class="backb" href="${parent}" aria-label="Back to ${({ '/work/': 'case studies', '/services/': 'services', '/about/': 'about', '/': 'home' })[parent]}">${use('back')}</a>` : ''}<a class="logo" href="/" aria-label="${h(site.name)}, home"><svg><use href="#logo"/></svg><b style="font-weight:500">Ansar</b></a><span class="ttl" aria-hidden="true">${home ? 'Ansar' : h(page.title)}</span>${links.map(item => link(item, 'opt')).join('')}<button id="skyb" type="button" aria-label="Change theme">${use('dusk')}<span>Dusk</span></button><a class="btn" href="${start}">Start</a></nav>
<nav id="tabbar" aria-label="Sections">${tabs.map(([label, href, name]) => `<a href="${href}"${inTab(href) ? ' aria-current="page"' : ''}${label === 'Start' ? ' class="mid"' : ''}>${inTab(href) ? '<i></i>' : ''}<span>${use(name)}</span>${label}</a>`).join('')}</nav>
<main id="main">${page.content}</main>
<footer><div class="wrap"><span>© ${new Date().getFullYear()} ${h(site.name)}, web developer in Lahore. Photographs are AI-generated scenes.</span><nav class="links" aria-label="Footer">${[['Case studies', '/work/'], ['Services', '/services/'], ['Résumé', '/resume/'], ['Privacy', '/privacy/'], ['GitHub', site.githubUrl], ['LinkedIn', site.linkedinUrl]].map(item => link(item)).join('')}</nav></div></footer></body></html>`;
}
