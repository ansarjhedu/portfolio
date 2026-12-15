import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setServers } from 'node:dns/promises';
import { createNotificationService } from '../server/notification-outbox.mjs';
import { createPortalRepository, closePortalDatabase } from '../server/portal-store.mjs';
import { validateRuntime } from '../server/runtime-config.mjs';
import { createMaintenanceWorker } from '../server/maintenance-worker.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
if (existsSync(join(root, '.env'))) process.loadEnvFile(join(root, '.env'));
const flags = process.argv.slice(2);
if (flags.some(flag => !['--once', '--public-dns'].includes(flag))) {
  console.error('Usage: npm run worker -- [--once] [--public-dns]'); process.exitCode = 1;
} else {
  let notifications, worker;
  try {
    validateRuntime();
    if (flags.includes('--public-dns')) setServers(['1.1.1.1', '8.8.8.8']);
    notifications = createNotificationService();
    worker = createMaintenanceWorker({ notifications, repository: createPortalRepository(),
      onError: area => console.error('Maintenance task needs attention: ' + area + '. Work will retry.'),
    });
    if (flags.includes('--once')) {
      const result = await worker.runOnce();
      console.log(JSON.stringify(result));
      if (result.notificationsFailed || result.cleanupFailed) process.exitCode = 1;
      await notifications.close(); await closePortalDatabase();
    } else {
      worker.start(); console.log('Portfolio notification and upload-cleanup worker started.');
      let closing = false;
      async function close() {
        if (closing) return; closing = true;
        const timeout = setTimeout(() => process.exit(1), 15_000); timeout.unref();
        await worker.stop(); await notifications.close(); await closePortalDatabase(); clearTimeout(timeout);
      }
      process.on('SIGINT', close); process.on('SIGTERM', close);
    }
  } catch {
    console.error('The maintenance worker could not start. Check private runtime configuration.');
    await notifications?.close().catch(() => {}); await closePortalDatabase().catch(() => {}); process.exitCode = 1;
  }
}
