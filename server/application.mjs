import http from 'node:http';
import { readFile, stat, realpath } from 'node:fs/promises';
import { resolve, join, sep, extname } from 'node:path';
import { createHash } from 'node:crypto';
import { createContactHandler } from './contact-handler.mjs';
import { createPortalHandler } from './portal-handler.mjs';

const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
  '.avif': 'image/avif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf', '.apk': 'application/vnd.android.package-archive' };
const baseHeaders = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY' };

export function createApplication({ directory, environment = process.env,
  contactHandler = createContactHandler({ environment }), portalHandler = createPortalHandler({ environment }) } = {}) {
  const configuredRoot = resolve(directory);
  return async (request, response) => {
    try {
      // Canonicalize both sides: Windows temp directories may use short names.
      const root = await realpath(configuredRoot);
      const within = path => path === root || path.startsWith(root + sep);
      const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      if (pathname === '/healthz') {
        if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405, { ...baseHeaders, Allow: 'GET, HEAD' }).end(); return; }
        response.writeHead(200, { ...baseHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        response.end(request.method === 'HEAD' ? undefined : JSON.stringify({ ok: true })); return;
      }
      if (pathname === '/api/contact' || pathname === '/api/contact/') { await contactHandler(request, response); return; }
      if (pathname === '/api/portal' || pathname.startsWith('/api/portal/')) {
        if (environment.PORTAL_ENABLED !== 'true') {
          response.writeHead(404, { ...baseHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify({ ok: false, message: 'Endpoint not found.' })); return;
        }
        await portalHandler(request, response); return;
      }
      if (pathname === '/api' || pathname.startsWith('/api/')) {
        response.writeHead(404, { ...baseHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify({ ok: false, message: 'Endpoint not found.' })); return;
      }
      if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405, { ...baseHeaders, Allow: 'GET, HEAD' }).end(); return; }
      let file = resolve(root, '.' + pathname), status = 200;
      if (!within(file)) { response.writeHead(403, baseHeaders).end(); return; }
      try {
        if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
        const resolved = await realpath(file);
        if (!within(resolved)) { response.writeHead(403, baseHeaders).end(); return; }
        file = resolved;
      } catch { file = join(root, '404.html'); status = 404; }
      const body = await readFile(file);
      const type = types[extname(file)] || 'application/octet-stream';
      const headers = { ...baseHeaders, 'Content-Type': type, 'Content-Length': body.length, 'Cache-Control': 'no-cache' };
      if (type.startsWith('text/html')) {
        const inlineHashes = [...body.toString().matchAll(/<script>([\s\S]*?)<\/script>/g)]
          .map(match => "'sha256-" + createHash('sha256').update(match[1]).digest('base64') + "'").join(' ');
        headers['Content-Security-Policy'] = `default-src 'self'; script-src 'self' ${inlineHashes}; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' blob: data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`;
        headers['Permissions-Policy'] = 'camera=(), microphone=(), geolocation=()';
      }
      if (pathname.startsWith('/portal/')) {
        headers['Cache-Control'] = 'no-store'; headers['X-Robots-Tag'] = 'noindex, nofollow';
      }
      response.writeHead(status, headers); response.end(request.method === 'HEAD' ? undefined : body);
    } catch {
      if (response.headersSent) response.destroy();
      else response.writeHead(503, { ...baseHeaders, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }).end('This page is temporarily unavailable.');
    }
  };
}

export function createApplicationServer(options) {
  const server = http.createServer(createApplication(options));
  server.requestTimeout = 30_000;
  server.headersTimeout = 10_000;
  server.keepAliveTimeout = 5_000;
  return server;
}
