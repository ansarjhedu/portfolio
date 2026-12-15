import { randomUUID } from 'node:crypto';
import { validateContactBody } from './contact-validation.mjs';

let connection;
let connectionUri;

export class ContactUnavailableError extends Error {
  constructor() { super('Contact storage is unavailable.'); this.name = 'ContactUnavailableError'; }
}

/** One shared MongoClient pool per process, including a reused serverless instance. */
async function databaseClient(uri) {
  if (connection && connectionUri === uri) return connection;
  if (connection && connectionUri !== uri) {
    const previous = await connection.catch(() => undefined);
    await previous?.close().catch(() => {});
  }
  connectionUri = uri;
  connection = (async () => {
    const { MongoClient } = await import('mongodb');
    const client = new MongoClient(uri, {
      maxPoolSize: 5,
      minPoolSize: 0,
      maxIdleTimeMS: 60000,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      waitQueueTimeoutMS: 5000,
      retryWrites: true,
    });
    try { await client.connect(); return client; }
    catch { await client.close().catch(() => {}); throw new ContactUnavailableError(); }
  })();
  // A failed connection is retried on a later request rather than cached forever.
  connection.catch(() => { connection = undefined; connectionUri = undefined; });
  return connection;
}

export function createContactRecord(input) {
  const { fields, errors } = validateContactBody(input);
  if (Object.keys(errors).length) throw new TypeError('Invalid contact inquiry.');
  // Fixed document keys and scalar-only values: input is never a query,
  // aggregation expression, operator, shell command, or executable code.
  return {
    _id: randomUUID(),
    intent: fields.intent,
    name: fields.name,
    email: fields.email,
    company: fields.company,
    timeline: fields.timeline,
    message: fields.message,
    status: 'new',
    createdAt: new Date(),
    source: 'portfolio-contact',
  };
}

export function createContactRepository(environment = process.env) {
  return {
    isConfigured() { return /^mongodb(?:\+srv)?:\/\//.test(environment.MONGODB_URI?.trim() || ''); },
    async insert(fields) {
      const record = createContactRecord(fields);
      if (!this.isConfigured()) throw new ContactUnavailableError();
      const database = environment.MONGODB_DB?.trim() || 'portfolio';
      const collection = environment.MONGODB_COLLECTION?.trim() || 'contact_inquiries';
      if (!/^[a-zA-Z0-9_-]{1,63}$/.test(database) || !/^[a-zA-Z0-9_-]{1,80}$/.test(collection)) throw new ContactUnavailableError();
      const client = await databaseClient(environment.MONGODB_URI.trim());
      // Written with the inquiry itself. A worker can recover the alert even if
      // the HTTP process exits before a separate outbox enqueue completes.
      record.notificationPending = true;
      const result = await client.db(database).collection(collection).insertOne(record, { writeConcern: { w: 'majority', wtimeoutMS: 5000 } });
      if (!result.acknowledged) throw new ContactUnavailableError();
      return record._id;
    },
  };
}

export async function closeContactDatabase() {
  const active = connection;
  connection = undefined;
  connectionUri = undefined;
  const client = await active?.catch(() => undefined);
  await client?.close();
}
