import { domainToASCII } from 'node:url';

const supportedFields = new Set(['intent', 'name', 'email', 'company', 'timeline', 'message', 'website']);
const singleLineControls = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/u;
const textControls = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u;
const directionControls = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u;
const markup = /<\/?[a-z][^>]*>|<!--|<!doctype\b|<\?/i;
const localPart = /^[a-z0-9!#$%&'*+/=?^_\x60{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_\x60{|}~-]+)*$/i;
const domainLabel = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;

// A contact mailbox uses an unquoted dot-atom and a public-style domain.
// This checks syntax only, without probing or sending mail to the address.
export function normalizeContactEmail(value) {
  if (typeof value !== 'string' || value.length > 254) return null;
  const separator = value.indexOf('@');
  if (separator < 1 || separator !== value.lastIndexOf('@')) return null;
  const local = value.slice(0, separator);
  const suppliedDomain = value.slice(separator + 1);
  if (local.length > 64 || !localPart.test(local)) return null;
  // Reject URL syntax before IDN conversion, rather than letting a host parser
  // turn an invalid address into a different, valid-looking destination.
  if (!suppliedDomain || /[\s/\\:?#%@[\]]/u.test(suppliedDomain)) return null;
  const domain = domainToASCII(suppliedDomain).toLowerCase();
  const labels = domain.split('.');
  if (!domain || domain.length > 253 || labels.length < 2 || labels.some(label => !domainLabel.test(label))) return null;
  const suffix = labels.at(-1);
  if (!/^(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/i.test(suffix)) return null;
  const normalized = local + '@' + domain;
  return normalized.length <= 254 ? normalized : null;
}

export function validateContactBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)
    || ![Object.prototype, null].includes(Object.getPrototypeOf(body))) {
    return { errors: { form: 'Please complete the contact form.' } };
  }
  const errors = {};
  if (Reflect.ownKeys(body).some(key => !supportedFields.has(key))) errors.form = 'The inquiry contains unsupported fields.';
  const fields = {};
  for (const key of supportedFields) {
    const value = Object.hasOwn(body, key) ? body[key] : undefined;
    if (value !== undefined && typeof value !== 'string') errors[key] = 'Enter a text value.';
    fields[key] = typeof value === 'string' ? value.trim() : '';
    if (typeof value !== 'string') continue;
    // Check the raw value before trim so trailing CR/LF cannot evade checks.
    if (directionControls.test(value) || (key === 'message' ? textControls : singleLineControls).test(value)) {
      errors[key] = key === 'message' ? 'Remove unsupported control characters from your message.' : 'Use a single line without control characters.';
    } else if (markup.test(value)) {
      errors[key] = 'Use plain text without HTML tags.';
    }
  }
  if (!['role', 'project'].includes(fields.intent)) errors.intent = 'Choose a role or project inquiry.';
  if (fields.name.length < 2 || fields.name.length > 100) errors.name = 'Enter your name using 2 to 100 characters.';
  const email = normalizeContactEmail(fields.email);
  if (!email) errors.email = 'Enter a valid email address, such as name@example.com.';
  else fields.email = email;
  if (fields.company.length > 150) errors.company = 'Keep the company name under 150 characters.';
  if (fields.timeline.length > 150) errors.timeline = 'Keep the timeline under 150 characters.';
  if (fields.message.length < 20 || fields.message.length > 5000) errors.message = 'Use 20 to 5,000 characters for your message.';
  if (fields.website) errors.form = 'Your inquiry could not be accepted. Please use the Gmail contact link.';
  delete fields.website;
  return { fields, errors };
}
