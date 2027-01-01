import { buildApi } from './api.ts';
import { openDb } from './db.ts';
import { createIngest } from './ingest.ts';

const db = openDb(process.env.DB_PATH ?? './var/dragao.db');
const ingest = createIngest(db);
const app = await buildApi(db, ingest.capabilities);
await app.listen({ port: Number(process.env.PORT ?? 8787), host: process.env.HOST ?? '0.0.0.0' });
const stop = ingest.start();
console.log('Dragão Live — serveur prêt', ingest.capabilities);
for (const s of ['SIGINT', 'SIGTERM'] as const) process.once(s, async () => { stop(); await app.close(); db.raw.close(); process.exit(0); });
