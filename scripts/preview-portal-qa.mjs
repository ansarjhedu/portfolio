// Explicit browser QA only: isolated MongoDB, local server, and fake SMTP.
// This must never run against the configured application database.
import http from 'node:http';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { readFile, realpath, stat, mkdir, writeFile } from 'node:fs/promises';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setServers } from 'node:dns';
import { setServers as setAsyncServers } from 'node:dns/promises';
import { MongoClient } from 'mongodb';
import { createPortalHandler } from '../server/portal-handler.mjs';
import { createPortalRepository, closePortalDatabase } from '../server/portal-store.mjs';
import { hashPassword } from '../server/portal-auth.mjs';

if (!process.argv.includes('--isolated-preview')) {
  throw new Error('Pass --isolated-preview to start the temporary portal QA server.');
}
if (process.argv.includes('--public-dns')) {
  // These changes affect this Node process only, never the OS resolver settings.
  setServers(['1.1.1.1', '8.8.8.8']);
  setAsyncServers(['1.1.1.1', '8.8.8.8']);
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.loadEnvFile(join(root, '.env'));
const testDatabase = 'portfolio_qa_portal_' + randomBytes(8).toString('hex');
const sessionReport = resolve(root, '../portfolio-audits/portal/browser-session.json');
const safeDatabase = () => /^portfolio_qa_portal_[a-f0-9]{16}$/.test(testDatabase)
  && testDatabase !== (process.env.MONGODB_DB?.trim() || 'portfolio');
if (!safeDatabase()) throw new Error('The QA database guard did not pass.');
if (!/^mongodb(?:\+srv)?:\/\//.test(process.env.MONGODB_URI?.trim() || '')) {
  throw new Error('Configure a private MongoDB connection before starting portal QA.');
}

const origin = 'http://localhost:4174';
const environment = {
  MONGODB_URI: process.env.MONGODB_URI,
  MONGODB_DB: testDatabase,
  PORTAL_SESSION_SECRET: randomBytes(48).toString('hex'),
  PORTAL_OWNER_EMAIL: 'owner@example.test',
  PORTAL_ORIGIN: origin,
  PORTAL_TRUST_PROXY: '0',
  PORTAL_EMAIL_NOTIFICATIONS: 'false',
};
const repository = createPortalRepository(environment);
const mailer = {
  isConfigured: () => true,
  async sendCode({ email, code }) {
    if (!email.endsWith('@example.test') || !/^\d{6}$/.test(code)) {
      throw new Error('The QA mailer accepts example.test addresses only.');
    }
    // These are deliberately test-only credentials in a disposable database.
    console.log('QA verification code: ' + email + ' ' + code);
  },
};
const handler = createPortalHandler({ environment, repository, mailer });
const administrativeClient = new MongoClient(environment.MONGODB_URI, {
  maxPoolSize: 1, serverSelectionTimeoutMS: 8000, connectTimeoutMS: 8000,
});
const output = await realpath(join(root, 'dist'));
const contentTypes = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
  '.avif': 'image/avif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
};
let closing = false, connected = false;
const testOwnerPassword = 'QA-owner-7!' + randomBytes(14).toString('hex');

function text(response, status, message) {
  response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end(message);
}
const server = http.createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Robots-Tag', 'noindex, nofollow');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('X-Frame-Options', 'DENY');
  response.setHeader('Referrer-Policy', 'same-origin');
  try {
    if (closing) { text(response, 503, 'QA preview is closing.'); return; }
    const pathname = decodeURIComponent(new URL(request.url, origin).pathname);
    if (pathname === '/api/portal' || pathname.startsWith('/api/portal/')) {
      await handler(request, response); return;
    }
    // No other API, especially the real inquiry API, is mounted here.
    if (pathname === '/api' || pathname.startsWith('/api/')) {
      text(response, 404, 'QA endpoint not found.'); return;
    }
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.setHeader('Allow', 'GET, HEAD'); text(response, 405, 'Method not supported.'); return;
    }
    if (pathname.split(/[\\/]/).some(part => part.startsWith('.'))) {
      text(response, 403, 'Path is unavailable.'); return;
    }
    let file = resolve(output, '.' + pathname), status = 200;
    if (file !== output && !file.startsWith(output + sep)) {
      text(response, 403, 'Path is unavailable.'); return;
    }
    try {
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
      file = await realpath(file);
      if (!file.startsWith(output + sep)) { text(response, 403, 'Path is unavailable.'); return; }
    } catch {
      file = await realpath(join(output, '404.html')); status = 404;
    }
    if (!file.startsWith(output + sep)) { text(response, 403, 'Path is unavailable.'); return; }
    const body = await readFile(file);
    const type = contentTypes[extname(file).toLowerCase()] || 'application/octet-stream';
    if (type.startsWith('text/html')) {
      const inlineHashes = [...body.toString().matchAll(/<script>([\s\S]*?)<\/script>/g)]
        .map(match => "'sha256-" + createHash('sha256').update(match[1]).digest('base64') + "'").join(' ');
      response.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' " + inlineHashes
        + "; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' blob: data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
      response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    }
    response.writeHead(status, { 'Content-Type': type, 'Content-Length': body.length });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    if (!response.headersSent) text(response, 500, 'Unable to serve the QA preview.');
    else response.destroy();
  }
});
server.requestTimeout = 30000;
server.headersTimeout = 10000;

async function cleanup(exitCode = 0) {
  if (closing) return;
  closing = true;
  let cleaned = !connected;
  try {
    if (server.listening) {
      const stopped = new Promise(resolveClose => server.close(resolveClose));
      server.closeAllConnections();
      await stopped;
    }
    await closePortalDatabase();
    if (connected && safeDatabase()) {
      await administrativeClient.db(testDatabase).dropDatabase(); cleaned = true;
    }
  } catch {
    cleaned = false;
  } finally {
    await administrativeClient.close().catch(() => {});
    await writeFile(sessionReport, JSON.stringify({ scope: 'Isolated portal browser QA', database: testDatabase, cleanedUp: cleaned, stoppedAt: new Date().toISOString() }, null, 2)).catch(() => {});
    console.log(cleaned ? 'QA temporary database cleanup: completed.'
      : 'QA temporary database cleanup: not confirmed. Temporary database: ' + testDatabase);
    process.exit(cleaned ? exitCode : 1);
  }
}
process.once('SIGINT', () => { void cleanup(); });
process.once('SIGTERM', () => { void cleanup(); });
// Piped Windows process controllers may terminate directly for Ctrl+C. A
// normal stdin command lets automation wait for the guarded cleanup instead.
process.stdin.setEncoding('utf8');
process.stdin.on('data', value => { if (value.trim() === 'stop') void cleanup(); });
process.stdin.resume();
server.once('error', () => {
  console.error('QA preview could not bind its local port.'); void cleanup(1);
});

try {
  await administrativeClient.connect(); connected = true;
  await repository.bootstrapOwnerPassword(environment.PORTAL_OWNER_EMAIL, await hashPassword(testOwnerPassword), Date.now());
  await mkdir(dirname(sessionReport), { recursive: true });
  await writeFile(sessionReport, JSON.stringify({ scope: 'Isolated portal browser QA', database: testDatabase, cleanedUp: false, startedAt: new Date().toISOString() }, null, 2));
  if (process.argv.includes('--workspace-fixture')) {
    const now = Date.now();
    const owner = await repository.findUserByEmail(environment.PORTAL_OWNER_EMAIL);
    const client = await repository.upsertUser('workspace-client@example.test', 'Workspace Client', now);
    const conversation = await repository.ensureConversation(client, now);
    let project = await repository.getProjectWorkspace(conversation._id, client);
    const change = async (actor, operation, fields) => {
      project = await repository.updateProjectWorkspace(conversation._id, actor, { operation, expectedVersion: project.version, ...fields }, now);
    };
    await change(client, 'saveBrief', { brief: { goal: 'Build a review workflow for a small store.', referenceSlug: 'echo-stream' } });
    await change(owner, 'publishSummary', { summary: { title: 'Store review workflow', scope: 'A configurable review and publishing workflow.', deliverables: 'Review collection\nReusable storefront widget', nextAction: 'Review the first template.' } });
    await change(owner, 'addMilestone', { title: 'Review widget template', description: 'A responsive template with configurable colors.' });
    await change(owner, 'updateMilestone', { milestoneId: project.milestones[0].id, status: 'ready_for_review', reviewNote: 'The template is ready for your review.' });
    await change(client, 'requestMeeting', { startAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(), timeZone: 'Asia/Karachi', durationMinutes: 30, note: 'Discuss the review workflow.' });
    await change(owner, 'confirmMeeting', { meetingId: project.meeting.id });
    if (process.argv.includes('--chat-fixture')) {
      const shared = [];
      for (const name of ['project-brief.txt', 'content-notes.txt']) {
        const buffer = Buffer.from('Disposable portal layout QA document.\n');
        shared.push(await repository.saveFile(conversation._id, client,
          { name, buffer, size: buffer.length, mimeType: 'text/plain' }, now));
      }
      await repository.postMessage(conversation, client,
        'I would like to bring the review collection and publishing workflow into one workspace. Here are the initial notes.',
        shared.map(file => file.id), randomUUID(), now);
      await repository.postMessage(conversation, owner,
        'Thanks for the brief. We can use reusable templates and clear review controls. I have added the scope and first milestone under Project.',
        [], randomUUID(), now + 1000);
      // An unshared draft must not inflate the visible shared-file count.
      const buffer = Buffer.from('Unshared disposable draft.\n');
      await repository.saveFile(conversation._id, client,
        { name: 'unshared-draft.txt', buffer, size: buffer.length, mimeType: 'text/plain' }, now);
    }
  }
  if (!closing) server.listen(4174, 'localhost', () => {
    console.log('QA preview: ' + origin + '/portal/');
    console.log('QA owner: owner@example.test. Test-only password: ' + testOwnerPassword);
    console.log('Use other example.test addresses for clients. No real emails are sent.');
    console.log('Type stop and press Enter for graceful cleanup.');
  });
} catch {
  console.error('QA preview could not connect to its isolated database.');
  await cleanup(1);
}
