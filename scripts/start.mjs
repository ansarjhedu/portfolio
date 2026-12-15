import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApplicationServer } from '../server/application.mjs';
import { validateRuntime } from '../server/runtime-config.mjs';
import { closeContactDatabase } from '../server/contact-store.mjs';
import { closePortalDatabase } from '../server/portal-store.mjs';
import { closeNotificationDatabase } from '../server/notification-outbox.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
if (existsSync(join(root, '.env'))) process.loadEnvFile(join(root, '.env'));
let server;
try {
  const { host, port } = validateRuntime();
  if (!existsSync(join(root, 'dist/index.html'))) throw new Error('Build the website with npm run build before starting it.');
  server = createApplicationServer({ directory: join(root, 'dist') });
  server.on('error', () => { console.error('The HTTP server could not start. Check the configured host and port.'); process.exitCode = 1; });
  server.listen(port, host, () => console.log('Portfolio HTTP server listening on port ' + server.address().port + '.'));
} catch (error) {
  console.error(error.message); process.exitCode = 1;
}
let closing = false;
async function close() {
  if (closing) return;
  closing = true;
  const timeout = setTimeout(() => process.exit(1), 15_000); timeout.unref();
  if (server?.listening) await new Promise(resolve => { server.close(resolve); server.closeIdleConnections(); });
  await Promise.allSettled([closeContactDatabase(), closePortalDatabase(), closeNotificationDatabase()]);
  clearTimeout(timeout);
}
process.on('SIGINT', close); process.on('SIGTERM', close);
