// Unshared brief text stays in this browser tab, scoped to a verified client's
// session identity and conversation. This module never calls the server.
const prefix = 'ansar-project-brief-draft:v1:';
const limits = { goal: 1000, requirements: 4000, targetDate: 10, budget: 120, referenceSlug: 80 };
const fields = Object.keys(limits);

function plainObject(value, allowed) {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value)
    && [Object.prototype, null].includes(Object.getPrototypeOf(value))
    && Reflect.ownKeys(value).every(key => allowed.includes(key)));
}
function identifier(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 128
    && !/[\s\u0000-\u001f\u007f-\u009f]/u.test(value);
}
function participant(user) {
  // publicUser is issued only after server verification; it contains no
  // emailVerifiedAt field. Do not accept an owner or an anonymous identity.
  return user?.role === 'client' && identifier(user.id) ? user.id : null;
}
function keyFor(user, conversationId) {
  const id = participant(user);
  return id && identifier(conversationId) ? prefix + JSON.stringify([id, conversationId]) : null;
}
function briefValues(value, complete = false) {
  if (!plainObject(value, fields) || (complete && fields.some(key => !Object.hasOwn(value, key)))) return null;
  const output = {};
  for (const key of fields) {
    const item = Object.hasOwn(value, key) ? value[key] : '';
    if (typeof item !== 'string' || item.length > limits[key]) return null;
    output[key] = item;
  }
  return output;
}
function version(value) { return Number.isSafeInteger(value) && value >= 0; }
function timestamp(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return false;
  const instant = new Date(value);
  return Number.isFinite(+instant) && instant.toISOString() === value;
}
function record(value) {
  if (!plainObject(value, ['values', 'version', 'savedAt']) || !version(value.version) || !timestamp(value.savedAt)) return null;
  const values = briefValues(value.values, true);
  return values ? { values, version: value.version, savedAt: value.savedAt } : null;
}
function copy(value) { return value ? { ...value, values: { ...value.values } } : null; }

// Outer whitespace is trimmed by the save endpoint. Treat its acknowledged
// value as the same brief without discarding meaningful internal whitespace.
export function compareBriefValues(a, b) {
  const left = briefValues(a), right = briefValues(b);
  return Boolean(left && right && fields.every(key => left[key].trim() === right[key].trim()));
}

export function briefDraftRecovery(draft, savedBrief, currentVersion) {
  const valid = record(draft), saved = briefValues(savedBrief);
  const shouldRestore = Boolean(valid && saved && version(currentVersion) && !compareBriefValues(valid.values, saved));
  return { shouldRestore, needsReview: shouldRestore && valid.version !== currentVersion };
}

export function createBriefDraftStore({ storage, now = () => Date.now() } = {}) {
  let backend = storage;
  if (backend === undefined) { try { backend = globalThis.sessionStorage; } catch { backend = null; } }
  if (!backend || !['getItem', 'setItem', 'removeItem'].every(method => typeof backend[method] === 'function')) backend = null;
  const memory = new Map(), overrides = new Map(), persisted = new Set();

  function removeKey(key) {
    memory.delete(key); persisted.delete(key);
    if (backend) {
      try { backend.removeItem(key); overrides.delete(key); return true; }
      catch { overrides.set(key, null); return false; }
    }
    overrides.set(key, null); return true;
  }

  return {
    load(user, conversationId) {
      const key = keyFor(user, conversationId); if (!key) return null;
      // A failed write must not allow an older storage value to win over the
      // current page's edits, and a failed removal must not resurrect them.
      if (overrides.has(key)) return copy(overrides.get(key));
      if (!backend) return copy(memory.get(key));
      let raw;
      try { raw = backend.getItem(key); }
      catch { persisted.delete(key); return copy(memory.get(key)); }
      if (raw === null) { memory.delete(key); persisted.delete(key); return null; }
      let value;
      // Five bounded strings need far less than this, even after JSON escapes.
      if (typeof raw === 'string' && raw.length <= 40000) {
        try { value = record(JSON.parse(raw)); } catch { /* Ignore invalid stored data. */ }
      }
      if (!value) { removeKey(key); return null; }
      memory.set(key, value); persisted.add(key); return copy(value);
    },
    save(user, conversationId, input) {
      const key = keyFor(user, conversationId);
      if (!key || !plainObject(input, ['values', 'version']) || !version(input.version)) return null;
      const values = briefValues(input.values); if (!values) return null;
      let savedAt;
      try { savedAt = new Date(now()).toISOString(); } catch { return null; }
      if (!timestamp(savedAt)) return null;
      const value = { values, version: input.version, savedAt };
      memory.set(key, value); persisted.delete(key);
      if (backend) {
        try { backend.setItem(key, JSON.stringify(value)); overrides.delete(key); persisted.add(key); }
        catch { overrides.set(key, value); }
      } else overrides.set(key, value);
      return copy(value);
    },
    remove(user, conversationId) {
      const key = keyFor(user, conversationId); return key ? removeKey(key) : false;
    },
    clearUser(user) {
      const id = participant(user); if (!id) return false;
      const keys = new Set([...memory.keys(), ...overrides.keys(), ...persisted]);
      let complete = true;
      if (backend) {
        try {
          if (!Number.isSafeInteger(backend.length) || backend.length < 0 || typeof backend.key !== 'function') complete = false;
          else for (let index = 0; index < backend.length; index += 1) keys.add(backend.key(index));
        } catch { complete = false; }
      }
      for (const key of keys) {
        if (typeof key !== 'string' || !key.startsWith(prefix)) continue;
        let scope;
        try { scope = JSON.parse(key.slice(prefix.length)); } catch { continue; }
        if (!Array.isArray(scope) || scope.length !== 2 || scope[0] !== id || !identifier(scope[1])) continue;
        if (!removeKey(key)) complete = false;
      }
      return complete;
    },
    isPersistent(user, conversationId) {
      const key = keyFor(user, conversationId); return Boolean(key && persisted.has(key) && !overrides.has(key));
    },
  };
}
