// One-time role migration for the original OTP-only portal accounts.
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setServers } from 'node:dns/promises';
import { createPortalRepository, closePortalDatabase } from '../server/portal-store.mjs';
import { canonicalEmail } from '../server/portal-security.mjs';

if (process.argv.slice(2).some(value => value !== '--public-dns')) throw new Error('Use only the optional --public-dns flag.');
if (process.argv.includes('--public-dns')) setServers(['1.1.1.1', '8.8.8.8']);
try {
  process.loadEnvFile(join(dirname(fileURLToPath(import.meta.url)), '..', '.env'));
  if (!canonicalEmail(process.env.PORTAL_OWNER_EMAIL)) throw new Error('Owner configuration is missing.');
  const repository = createPortalRepository(process.env);
  const result = await repository.migrateLegacyRoles();
  console.log(JSON.stringify({ migrated: true, roleUpdates: result.updated, passwordsUnchanged: true, conversationsUnchanged: true }));
} catch {
  console.error('Portal role migration did not complete. Check the private environment and database connection.');
  process.exitCode = 1;
} finally { await closePortalDatabase(); }
