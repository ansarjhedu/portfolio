import { mkdir, writeFile, cp, rm } from 'node:fs/promises';
import { dirname, resolve, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPages } from '../src/pages.mjs';
import { layout } from '../src/components.mjs';
import { site } from '../src/data/site.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(root, 'dist');
if (dirname(output) !== root || !output.endsWith('dist')) throw new Error('Invalid build output directory.');
const origin = (site.siteUrl || process.env.SITE_URL || '').replace(/\/$/, '');
if (origin && !/^https?:\/\//.test(origin)) throw new Error('site.siteUrl must be an absolute HTTP or HTTPS URL.');
const pages = getPages();
const routePaths = pages.map(page => page.path);
if (new Set(routePaths).size !== routePaths.length) throw new Error('Duplicate page route.');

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
const xmlEscape = text => text.replace(/[&<>"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[character]);
const sitemap = origin ? pages.filter(page => page.path !== '/404.html').map(page => `<url><loc>${xmlEscape(new URL(page.path, origin).href)}</loc></url>`).join('') : '';
await writeFile(join(output, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemap}</urlset>`);
await writeFile(join(output, 'robots.txt'), `User-agent: *\nAllow: /\n${origin ? `Sitemap: ${origin}/sitemap.xml\n` : ''}`);
console.log(`Built ${pages.length} pages in dist${site.isPlaceholder ? ' (draft, noindex)' : ''}.`);
