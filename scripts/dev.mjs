import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { watch, existsSync } from 'node:fs';
import { resolve, dirname, join, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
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
const contentTypes = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.pdf': 'application/pdf' };
const server = http.createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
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
    response.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch { response.writeHead(500).end('Unable to serve this page.'); }
});
server.listen(port, '127.0.0.1', () => console.log(`Local: http://127.0.0.1:${port}`));
server.on('error', error => { console.error(error.message); process.exit(1); });
let rebuildTimer;
const watchers = preview ? [] : ['src', 'public'].map(directory => watch(join(root, directory), { recursive: true }, () => {
  clearTimeout(rebuildTimer);
  rebuildTimer = setTimeout(build, 160);
}));
function close() {
  watchers.forEach(watcher => watcher.close());
  clients.forEach(client => client.end());
  server.close(() => process.exit(0));
}
process.on('SIGINT', close);
process.on('SIGTERM', close);
