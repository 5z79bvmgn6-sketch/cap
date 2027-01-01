import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import Fastify, { type FastifyRequest } from 'fastify';
import rateLimit from '@fastify/rate-limit';
import cors from '@fastify/cors';
import { z } from 'zod';
import { CATEGORIES } from '../../shared/notifications.ts';
import { kickoff } from '../../shared/time.ts';
import type { Db } from './db.ts';
import { cluster } from './news.ts';
import { ask, assistantReady, translate } from './assistant.ts';
import { SEASON, supplement } from './supplement.ts';

const lang = z.enum(['pt', 'fr', 'en']);
const section = z.enum(['first', 'women', 'b', 'youth', 'basket', 'handball', 'hockey', 'other', 'board', 'finance', 'museum', 'foundation', 'shop', 'tickets']);
const cat = z.string().refine((x) => CATEGORIES.some((c) => c.id === x));
const sound = z.enum(['crowd', 'dragon', 'drum', 'whistle', 'title', 'default', 'none']);
const hm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const Prefs = z.object({
  sections: z.array(section).max(14),
  notif: z.object({ enabled: z.record(cat, z.boolean()), sounds: z.record(cat, sound), quiet: z.object({ on: z.boolean(), from: hm, to: hm, exceptGoals: z.boolean() }), tz: z.string().max(60) }),
});
const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export async function buildApi(db: Db, capabilities: { live: boolean; standings: boolean; shop: boolean }) {
  const app = Fastify({ logger: process.env.NODE_ENV === 'test' ? false : { level: 'warn' }, bodyLimit: 64 * 1024, trustProxy: !!process.env.TRUST_PROXY });
  await app.register(cors, { origin: process.env.CORS_ORIGIN?.split(',') ?? false });
  await app.register(rateLimit, { max: 120, timeWindow: '1 minute' });
  app.setErrorHandler((e: Error & { statusCode?: number }, _q, r) => {
    const code = e instanceof z.ZodError ? 400 : e.statusCode ?? 500;
    if (code >= 500) app.log.error(e);
    void r.code(code).send({ error: code === 400 ? 'invalid' : code === 429 ? 'rate_limited' : code >= 500 ? 'internal' : e.message });
  });

  /** Pas de compte ni d'e-mail : un identifiant d'appareil et un secret, dont seul le condensat est conservé. */
  const device = (q: FastifyRequest): string => {
    const [id, secret] = (q.headers.authorization ?? '').replace(/^Device /, '').split(':');
    const row = id && secret ? (db.raw.prepare('SELECT secret FROM devices WHERE id=?').get(id) as { secret: string } | undefined) : undefined;
    if (!row || !timingSafeEqual(Buffer.from(row.secret), Buffer.from(sha(secret!)))) throw Object.assign(new Error('unauthorized'), { statusCode: 401 });
    return id!;
  };

  app.get('/health', () => ({ ok: true }));
  app.get('/v1/bootstrap', async (_q, r) => {
    const official = db.get('standings'), squad = db.get('squad'), at = db.get('matchesAt');
    void r.header('cache-control', 'public, max-age=20');
    return {
      collectedAt: at?.at ?? supplement.collectedAt, season: SEASON, capabilities: { ...capabilities, assistant: assistantReady() },
      matches: db.matches(SEASON), archive: db.matches().filter((m) => m.season !== SEASON && (m.home === 'porto' || m.away === 'porto')),
      standings: official ? { asOf: official.at, source: { name: 'football-data.org', url: 'https://www.football-data.org' }, rows: official.value } : null,
      partial: official ? null : supplement.standing,
      squad: squad ? { asOf: squad.at, source: { name: 'football-data.org' }, players: squad.value } : { asOf: supplement.collectedAt, source: supplement.squadSource, players: supplement.squad },
      news: cluster(db.news()).slice(0, 80),
    };
  });
  app.get('/v1/matches/:id', (q) => { const { id } = z.object({ id: z.string().max(200) }).parse(q.params); const d = db.detail(id); if (!d) throw Object.assign(new Error('unavailable'), { statusCode: 404 }); return d; });
  app.get('/v1/sources', () => db.sources().map(({ id, last_ok, last_try, error, failures }) => ({ id, lastOk: last_ok, lastTry: last_try, ok: !error, failures })));
  app.get('/v1/products', () => ({ available: capabilities.shop, items: db.products() }));

  app.post('/v1/devices', { config: { rateLimit: { max: 10, timeWindow: '1 hour' } } }, () => {
    const id = randomBytes(12).toString('hex'), secret = randomBytes(24).toString('hex');
    db.raw.prepare('INSERT INTO devices(id, secret, seen) VALUES(?,?,?)').run(id, sha(secret), new Date().toISOString());
    return { id, secret };
  });
  app.put('/v1/me', (q) => {
    const id = device(q);
    const b = z.object({ lang, prefs: Prefs, state: z.record(z.string().max(40), z.unknown()).optional(), pushToken: z.string().regex(/^Expo(nent)?PushToken\[[\w-]+\]$/).nullable().optional(), activityToken: z.string().regex(/^[0-9a-f]{32,400}$/i).nullable().optional() }).parse(q.body);
    if (b.pushToken) db.raw.prepare('UPDATE devices SET push_token=NULL WHERE push_token=? AND id<>?').run(b.pushToken, id);
    db.raw.prepare('UPDATE devices SET lang=?, prefs=?, state=COALESCE(?,state), push_token=CASE WHEN ? THEN ? ELSE push_token END, activity_token=CASE WHEN ? THEN ? ELSE activity_token END, seen=? WHERE id=?')
      .run(b.lang, JSON.stringify(b.prefs), b.state ? JSON.stringify(b.state) : null, +(b.pushToken !== undefined), b.pushToken ?? null, +(b.activityToken !== undefined), b.activityToken ?? null, new Date().toISOString(), id);
    return { ok: true };
  });
  app.get('/v1/me', (q) => { const r = db.raw.prepare('SELECT lang, prefs, state FROM devices WHERE id=?').get(device(q)) as any; return { lang: r.lang, prefs: JSON.parse(r.prefs ?? 'null'), state: JSON.parse(r.state ?? 'null') }; });
  app.delete('/v1/me', (q) => { db.raw.prepare('DELETE FROM devices WHERE id=?').run(device(q)); return { ok: true }; });
  app.put('/v1/wishes/:id', (q) => { db.raw.prepare('INSERT OR IGNORE INTO wishes VALUES(?,?)').run(z.object({ id: z.string().max(100) }).parse(q.params).id, device(q)); return { ok: true }; });
  app.delete('/v1/wishes/:id', (q) => { db.raw.prepare('DELETE FROM wishes WHERE product=? AND device=?').run((q.params as { id: string }).id, device(q)); return { ok: true }; });

  /** Vote fermé : uniquement un joueur de l'effectif, dans les 48 h. Aucun texte libre, donc rien à modérer. */
  const tally = (m: string) => db.raw.prepare('SELECT player, COUNT(*) n FROM votes WHERE match_id=? GROUP BY player ORDER BY n DESC').all(m);
  app.get('/v1/votes/:match', (q) => tally((q.params as { match: string }).match));
  app.put('/v1/votes/:match', (q) => {
    const id = device(q), { match } = z.object({ match: z.string().max(200) }).parse(q.params), { player } = z.object({ player: z.string().max(40) }).parse(q.body);
    const m = db.matches(SEASON).find((x) => x.id === match);
    const squad = (db.get<{ id: string }[]>('squad')?.value ?? supplement.squad).map((p) => p.id);
    if (m?.status !== 'finished' || Date.now() - kickoff(m) > 50 * 3600_000 || !squad.includes(player)) throw Object.assign(new Error('closed'), { statusCode: 409 });
    db.raw.prepare('INSERT INTO votes VALUES(?,?,?) ON CONFLICT(match_id,device) DO UPDATE SET player=excluded.player').run(match, id, player);
    return tally(match);
  });

  const slow = { config: { rateLimit: { max: 12, timeWindow: '1 minute' } } };
  app.post('/v1/translate', slow, async (q) => { device(q); const b = z.object({ ids: z.array(z.string().max(32)).min(1).max(20), lang }).parse(q.body); return translate(db, b.ids, b.lang); });
  app.post('/v1/assistant', slow, async (q) => {
    device(q);
    const b = z.object({ lang, messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1).max(2000) })).min(1).max(12) }).parse(q.body);
    if (b.messages.at(-1)!.role !== 'user' || b.messages[0]!.role !== 'user') throw Object.assign(new Error('invalid'), { statusCode: 400 });
    const a = await ask(db, b.messages, b.lang);
    if (!a) throw Object.assign(new Error('assistant_unavailable'), { statusCode: 503 });
    return a;
  });
  return app;
}
