// Trusted, local-only owner bootstrap. Passwords never use arguments, files,
// environment variables, clipboard access, or terminal echo.
import { emitKeypressEvents } from 'node:readline';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setServers } from 'node:dns/promises';
import { hashPassword, validatePassword } from '../server/portal-auth.mjs';
import { canonicalEmail } from '../server/portal-security.mjs';
import { createPortalRepository, closePortalDatabase } from '../server/portal-store.mjs';

const input = process.stdin;
const output = process.stdout;
const initialRawMode = Boolean(input.isRaw);
const arguments_ = process.argv.slice(2);
class SetupError extends Error {}
class Cancelled extends Error {}

function hiddenQuestion(prompt) {
  return new Promise((resolve, reject) => {
    let value = '';
    const wasRaw = Boolean(input.isRaw);
    const wasPaused = input.isPaused();
    let complete = false;
    function finish(error) {
      if (complete) return;
      complete = true;
      input.removeListener('keypress', onKey);
      input.removeListener('end', onEnd);
      input.removeListener('error', onError);
      process.removeListener('SIGTERM', onTerminate);
      try { input.setRawMode(wasRaw); } catch {}
      if (wasPaused) input.pause();
      output.write('\n');
      if (error) { value = ''; reject(error); }
      else { const answer = value; value = ''; resolve(answer); }
    }
    function onEnd() { finish(new Cancelled()); }
    function onError() { finish(new SetupError('The private password prompt could not be read.')); }
    function onTerminate() { finish(new Cancelled()); }
    function onKey(text, key = {}) {
      if ((key.ctrl && ['c', 'd'].includes(key.name)) || key.name === 'escape') {
        finish(new Cancelled()); return;
      }
      if (key.name === 'return' || key.name === 'enter') { finish(); return; }
      if (key.name === 'backspace' || key.name === 'delete') { value = [...value].slice(0, -1).join(''); return; }
      // Never append control sequences from navigation or terminal shortcuts.
      // Limit the hidden buffer before bcrypt validation, including large pastes.
      if (!key.ctrl && !key.meta && typeof text === 'string' && !/[\u0000-\u001f\u007f-\u009f]/u.test(text)) {
        if (Buffer.byteLength(value, 'utf8') + Buffer.byteLength(text, 'utf8') > 512) {
          finish(new SetupError('The password input is too long. Nothing was changed.')); return;
        }
        value += text;
      }
    }
    output.write(prompt);
    input.on('keypress', onKey);
    input.once('end', onEnd);
    input.once('error', onError);
    process.once('SIGTERM', onTerminate);
    input.setRawMode(true);
    input.resume();
  });
}

async function main() {
  if (arguments_.some(value => value !== '--public-dns') || new Set(arguments_).size !== arguments_.length) {
    throw new SetupError('Usage: npm run portal:owner-password -- [--public-dns]. Never put a password in the command.');
  }
  if (!input.isTTY || !output.isTTY || typeof input.setRawMode !== 'function') {
    throw new SetupError('Use an interactive terminal to enter the owner password privately. Piped input is not accepted.');
  }
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  try { process.loadEnvFile(join(root, '.env')); }
  catch { throw new SetupError('The private project .env file could not be loaded.'); }
  const email = canonicalEmail(process.env.PORTAL_OWNER_EMAIL);
  if (!email) throw new SetupError('Configure a valid PORTAL_OWNER_EMAIL in the private project environment.');
  const repository = createPortalRepository(process.env);
  if (!repository.isConfigured() || typeof repository.bootstrapOwnerPassword !== 'function') {
    throw new SetupError('The owner password service or private database configuration is not available.');
  }
  if (arguments_.includes('--public-dns')) setServers(['1.1.1.1', '8.8.8.8']);
  emitKeypressEvents(input);
  output.write('Set the password for ' + email + '.\n');
  output.write('Use at least 8 characters with a letter, a number, and a symbol (maximum 72 UTF-8 bytes). Existing owner sessions will be signed out.\n');
  let password = '', confirmation = '', passwordHash = '';
  try {
    password = await hiddenQuestion('New password (hidden): ');
    try { validatePassword(password); }
    catch (error) { throw new SetupError(error.message); }
    confirmation = await hiddenQuestion('Confirm password (hidden): ');
    if (password !== confirmation) throw new SetupError('The passwords did not match. Nothing was changed.');
    output.write('Saving the owner password securely…\n');
    passwordHash = await hashPassword(password);
    password = ''; confirmation = '';
    await repository.bootstrapOwnerPassword(email, passwordHash, Date.now());
    output.write('Owner password saved for ' + email + '. Role: owner. Previous owner sessions were revoked.\n');
    output.write('Open /portal/inbox/ and sign in with this email and password.\n');
  } finally {
    password = ''; confirmation = ''; passwordHash = '';
    try { input.setRawMode(initialRawMode); } catch {}
    input.pause();
  }
}

try { await main(); }
catch (error) {
  if (error instanceof Cancelled) { console.error('Owner password setup cancelled. Nothing was changed.'); process.exitCode = 130; }
  else {
    console.error(error instanceof SetupError ? error.message : 'Owner password setup could not be completed. Check the private database connection and try again.');
    process.exitCode = 1;
  }
} finally {
  await closePortalDatabase().catch(() => {});
}
