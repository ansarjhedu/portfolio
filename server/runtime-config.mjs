import { canonicalEmail } from './portal-security.mjs';

function httpsOrigin(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && url.origin === value;
  } catch { return false; }
}

// Return key names only. Configuration errors must never expose secret values.
export function productionConfigurationErrors(environment = process.env) {
  const errors = [];
  if (!/^mongodb(?:\+srv)?:\/\//.test(environment.MONGODB_URI || '')) errors.push('MONGODB_URI');
  if (!/^[a-zA-Z0-9_-]{1,63}$/.test(environment.MONGODB_DB || 'portfolio')) errors.push('MONGODB_DB');
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(environment.MONGODB_COLLECTION || 'contact_inquiries')) errors.push('MONGODB_COLLECTION');
  if (!canonicalEmail(environment.PORTAL_OWNER_EMAIL)) errors.push('PORTAL_OWNER_EMAIL');
  if ((environment.PORTAL_SESSION_SECRET || '').length < 32) errors.push('PORTAL_SESSION_SECRET');
  if (!httpsOrigin(environment.CONTACT_ORIGIN)) errors.push('CONTACT_ORIGIN');
  if (!httpsOrigin(environment.PORTAL_ORIGIN) || environment.PORTAL_ORIGIN !== environment.CONTACT_ORIGIN) errors.push('PORTAL_ORIGIN');
  for (const key of ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS']) if (!environment[key]?.trim()) errors.push(key);
  if (!['465', '587'].includes(String(environment.SMTP_PORT || '465'))) errors.push('SMTP_PORT');
  if (environment.SMTP_FROM && /[\r\n]/.test(environment.SMTP_FROM)) errors.push('SMTP_FROM');
  for (const key of ['CONTACT_TRUST_PROXY', 'PORTAL_TRUST_PROXY']) {
    if (environment[key] !== undefined && !['0', '1'].includes(environment[key])) errors.push(key);
  }
  return errors;
}

export function validateRuntime(environment = process.env) {
  const port = Number(environment.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be an integer from 1 to 65535.');
  if (environment.NODE_ENV === 'production') {
    const errors = productionConfigurationErrors(environment);
    if (errors.length) throw new Error('Configure these production settings: ' + errors.join(', ') + '.');
  }
  return { port, host: environment.HOST || (environment.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1') };
}
