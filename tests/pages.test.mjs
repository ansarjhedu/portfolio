import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

// Renders in a separate process, because the address is read when the data loads.
const render = address => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `
  import { getPages } from './src/pages.mjs'; import { layout } from './src/components.mjs';
  console.log(JSON.stringify(getPages().map(page => ({ path: page.path, redirect: !!page.redirectTo, html: layout(page, ${JSON.stringify(address)}) }))));
`], { env: { ...process.env, SITE_URL: address, PORTAL_ENABLED: 'false' }, maxBuffer: 2 ** 26 }));
const find = (html, pattern) => html.match(pattern)?.[1];

test('every page stays hidden from search until SITE_URL is set', () => {
  for (const { path, html } of render('')) assert.match(html, /content="noindex, follow"/, path);
});

test('with SITE_URL, public pages are indexable, unique, and fully tagged', () => {
  const pages = render('https://example.com').filter(page => !page.redirect && page.path !== '/404.html');
  const titles = new Set(), descriptions = new Set();
  for (const { path, html } of pages) {
    assert.match(html, /content="index, follow"/, path);
    assert.equal(find(html, /rel="canonical" href="([^"]+)"/), 'https://example.com' + path);
    assert.equal(html.match(/<h1[ >]/g)?.length, 1, `${path} needs exactly one h1`);
    const title = find(html, /<title>([^<]+)</), description = find(html, /name="description" content="([^"]+)"/);
    assert(!titles.has(title), `Repeated title: ${title}`); titles.add(title);
    assert(!descriptions.has(description), `Repeated description on ${path}`); descriptions.add(description);
    for (const [, data] of html.matchAll(/ld\+json">(.*?)<\/script>/g)) JSON.parse(data);
  }
});
