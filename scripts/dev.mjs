import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { watch, existsSync } from 'node:fs';
import { resolve, dirname, join, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createContactHandler } from '../server/contact-handler.mjs';
import { closeContactDatabase } from '../server/contact-store.mjs';
import { createPortalHandler } from '../server/portal-handler.mjs';
import { closePortalDatabase } from '../server/portal-store.mjs';
import { closeNotificationDatabase } from '../server/notification-outbox.mjs';
import { createHash } from 'node:crypto';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
if (existsSync(join(root, '.env'))) process.loadEnvFile(join(root, '.env'));
const output = join(root, 'dist');
const preview = process.argv.includes('--preview');
const portFlag = process.argv.indexOf('--port');
const port = Number(portFlag >= 0 ? process.argv[portFlag + 1] : process.env.PORT || 4173);
const clients = new Set();
let buildInProgress = false;
let buildQueued = false;

async function build() {
  if (buildInProgress) { buildQueued = true; return; }
  buildInProgress = true;
  const success = await new Promise(resolveBuild => {
    const child = spawn(process.execPath, ['scripts/build.mjs'], { cwd: root, stdio: 'inherit' });
    child.on('error', error => { console.error(error.message); resolveBuild(false); });
    child.on('exit', code => resolveBuild(code === 0));
  });
  buildInProgress = false;
  if (success) clients.forEach(client => client.write('data: reload\n\n'));
  if (buildQueued) { buildQueued = false; await build(); }
  return success;
}

if (!preview || !existsSync(join(output, 'index.html'))) {
  if (!await build()) process.exit(1);
}
const contentTypes = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.pdf': 'application/pdf' };
const contactHandler = createContactHandler();
const portalHandler = createPortalHandler();
const server = http.createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (pathname === '/api/portal' || pathname.startsWith('/api/portal/')) {
      if (process.env.PORTAL_ENABLED !== 'true') {
        response.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }).end(JSON.stringify({ ok: false, message: 'Endpoint not found.' }));
        return;
      }
      await portalHandler(request, response);
      return;
    }
    if (pathname === '/api/contact' || pathname === '/api/contact/') {
      await contactHandler(request, response);
      return;
    }
    if (pathname === '/api' || pathname.startsWith('/api/')) {
      response.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }).end(JSON.stringify({ ok: false, message: 'Endpoint not found.' }));
      return;
    }
    if (!preview && pathname === '/__events') {
      response.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      response.write(': connected\n\n');
      clients.add(response);
      request.on('close', () => clients.delete(response));
      return;
    }
    let file = resolve(output, '.' + pathname);
    if (file !== output && !file.startsWith(output + sep)) { response.writeHead(403).end(); return; }
    let status = 200;
    try {
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
      await stat(file);
    } catch { file = join(output, '404.html'); status = 404; }
    let body = await readFile(file);
    const type = contentTypes[extname(file)] || 'application/octet-stream';
    if (!preview && type.startsWith('text/html')) body = Buffer.from(body.toString().replace('</body>', '<script>new EventSource("/__events").onmessage=()=>location.reload()</script></body>'));
    const pageHeaders = {};
    if (pathname.startsWith('/portal/')) {
      const inlineHashes = [...body.toString().matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => `'sha256-${createHash('sha256').update(match[1]).digest('base64')}'`).join(' ');
      pageHeaders['Content-Security-Policy'] = `default-src 'self'; script-src 'self' ${inlineHashes}; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' blob: data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`;
      pageHeaders['X-Frame-Options'] = 'DENY';
      pageHeaders['Referrer-Policy'] = 'same-origin';
      pageHeaders['Permissions-Policy'] = 'camera=(), microphone=(), geolocation=()';
      pageHeaders['X-Robots-Tag'] = 'noindex, nofollow';
    }
    response.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...pageHeaders });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch { response.writeHead(500).end('Unable to serve this page.'); }
});
server.requestTimeout = 30000;
server.headersTimeout = 10000;
server.listen(port, '127.0.0.1', () => console.log(`Local: http://127.0.0.1:${server.address().port}`));
server.on('error', error => { console.error(error.message); process.exit(1); });
let rebuildTimer;
const watchers = preview ? [] : ['src', 'public'].map(directory => watch(join(root, directory), { recursive: true }, () => {
  clearTimeout(rebuildTimer);
  rebuildTimer = setTimeout(build, 160);
}));
function close() {
  watchers.forEach(watcher => watcher.close());
  clients.forEach(client => client.end());
  server.close(async () => { await Promise.allSettled([closeContactDatabase(), closePortalDatabase(), closeNotificationDatabase()]); process.exit(0); });
}
process.on('SIGINT', close);
process.on('SIGTERM', close);
