import { mkdir, writeFile, cp, rm } from 'node:fs/promises';
import { dirname, resolve, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { getPages } from '../src/pages.mjs';
import { layout } from '../src/components.mjs';
import { site, projects } from '../src/data/site.mjs';
import { caseStudies } from '../src/data/case-studies.mjs';
import { projectReferenceSlugs } from '../server/project-reference.mjs';
import { clientPortalEnabled } from '../src/data/features.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
for (const script of ['src/client.js', 'src/studio/site.js', 'src/studio/home.js', ...(clientPortalEnabled ? ['src/portal-client.js', 'src/portal-message-search.js', 'src/portal-context.mjs', 'src/project-workspace-client.js', 'src/project-workspace-state.mjs', 'src/project-brief-draft.mjs', 'src/meeting-request-client.js', 'src/meeting-time.mjs'] : [])]) {
  if (spawnSync(process.execPath, ['--check', join(root, script)], { stdio: 'inherit' }).status !== 0) throw new Error('Browser script syntax check failed.');
}
const output = join(root, 'dist');
if (dirname(output) !== root || !output.endsWith('dist')) throw new Error('Invalid build output directory.');
const origin = (process.env.SITE_URL || site.siteUrl || '').replace(/\/$/, '');
if (origin && !/^https?:\/\//.test(origin)) throw new Error('site.siteUrl must be an absolute HTTP or HTTPS URL.');
const pages = getPages();
const routePaths = pages.map(page => page.path);
if (new Set(routePaths).size !== routePaths.length) throw new Error('Duplicate page route.');
if (JSON.stringify([...projectReferenceSlugs].sort()) !== JSON.stringify(projects.map(project => project.slug).sort())) throw new Error('Update server/project-reference.mjs to match the public case studies.');

if (JSON.stringify(caseStudies.map(entry => entry.slug).sort()) !== JSON.stringify(projects.map(project => project.slug).sort())) throw new Error('Every project needs a case study in src/data/case-studies.mjs.');

await rm(output, { recursive: true, force: true });
await mkdir(join(output, 'assets'), { recursive: true });
await cp(join(root, 'public'), output, { recursive: true });
for (const page of pages) {
  const relativePath = page.path === '/' ? 'index.html' : page.path.endsWith('.html') ? page.path.slice(1) : join(page.path.slice(1), 'index.html');
  const destination = resolve(output, relativePath);
  if (!destination.startsWith(output + sep)) throw new Error('Page route escapes build output.');
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, layout(page, origin));
}
await cp(join(root, 'src/styles.css'), join(output, 'assets/styles.css'));
await cp(join(root, 'src/client.js'), join(output, 'assets/client.js'));
await mkdir(join(output, 'assets/studio'), { recursive: true });
for (const file of ['shell.css', 'studio.css', 'inner.css', 'site.js', 'home.js']) await cp(join(root, 'src/studio', file), join(output, 'assets/studio', file));
if (clientPortalEnabled) {
  await cp(join(root, 'src/portal.css'), join(output, 'assets/portal.css'));
  await cp(join(root, 'src/portal-themes.css'), join(output, 'assets/portal-themes.css'));
  await cp(join(root, 'src/portal-client.js'), join(output, 'assets/portal-client.js'));
  await cp(join(root, 'src/portal-state.mjs'), join(output, 'assets/portal-state.mjs'));
  for (const file of ['portal-context.mjs', 'portal-message-search.js', 'project-workspace-client.js', 'project-workspace-state.mjs', 'project-brief-draft.mjs', 'meeting-request-client.js', 'meeting-time.mjs']) await cp(join(root, 'src', file), join(output, 'assets', file));
  await writeFile(join(output, 'assets/project-index.json'), JSON.stringify(projects.map(({ slug, name }) => ({ slug, name }))));
}
const xmlEscape = text => text.replace(/[&<>"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[character]);
const sitemap = origin && !site.isPlaceholder ? pages.filter(page => page.path !== '/404.html' && !page.redirectTo && !page.noindex).map(page => `<url><loc>${xmlEscape(new URL(page.path, origin).href)}</loc></url>`).join('') : '';
await writeFile(join(output, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemap}</urlset>`);
await writeFile(join(output, 'robots.txt'), `User-agent: *\nAllow: /\n${origin && !site.isPlaceholder ? `Sitemap: ${origin}/sitemap.xml\n` : ''}`);
console.log(`Built ${pages.length} pages in dist${site.isPlaceholder ? ' (draft, noindex)' : ''}${clientPortalEnabled ? '' : ' (client portal detached)'}.`);
