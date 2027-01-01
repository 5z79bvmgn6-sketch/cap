import http2 from 'node:http2';
import { createSign } from 'node:crypto';
import type { Lang, Match, Section } from '../../shared/types.ts';
import { decide, defaultPrefs, type NotifPrefs } from '../../shared/notifications.ts';
import { team } from '../../shared/teams.ts';
import type { Db } from './db.ts';
import { render, type Draft } from './alerts.ts';

interface Row { id: string; push_token: string; lang: Lang; prefs: string }
const EXPO = 'https://exp.host/--/api/v2/push';
const headers = () => ({ 'content-type': 'application/json', ...(process.env.EXPO_ACCESS_TOKEN ? { authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` } : {}) });

/** Calcule les messages ; séparé de l'envoi pour être testable. */
export function plan(db: Db, drafts: Draft[], now = Date.now()) {
  if (!drafts.length) return [];
  const rows = db.raw.prepare('SELECT id, push_token, lang, prefs FROM devices WHERE push_token IS NOT NULL').all() as unknown as Row[];
  const claim = db.raw.prepare('INSERT OR IGNORE INTO sent VALUES(?,?,?)');
  const wishes = db.raw.prepare('SELECT 1 FROM wishes WHERE device=? AND product=?');
  const out: { device: string; message: object }[] = [];
  for (const r of rows) {
    const p = JSON.parse(r.prefs || '{}') as { notif?: NotifPrefs; sections?: Section[] };
    for (const d of drafts) {
      // Baisse de prix et retour en stock ne partent qu'à ceux qui suivent l'article.
      if (d.key.startsWith('shop:') && !wishes.get(r.id, d.key.split(':')[1]!)) continue;
      const v = decide(p.notif ?? defaultPrefs(), p.sections ?? ['first'], d.category, d.section, now);
      if (!v.send || !claim.run(d.key, r.id, new Date(now).toISOString()).changes) continue;
      const a = render(d, r.lang ?? 'pt');
      out.push({ device: r.id, message: { to: r.push_token, title: a.title, body: a.body, data: { path: a.path, category: a.category }, channelId: v.channel,
        sound: v.sound === 'none' ? null : v.sound === 'default' ? 'default' : `${v.sound}.wav`, priority: 'high',
        interruptionLevel: ['goal', 'goal_against', 'kickoff'].includes(a.category) ? 'time-sensitive' : 'active', ttl: d.key.includes(':g') ? 600 : 7200 } });
    }
  }
  return out;
}
export async function send(db: Db, msgs: ReturnType<typeof plan>) {
  for (let i = 0; i < msgs.length; i += 100) {
    const part = msgs.slice(i, i + 100);
    const r = await fetch(`${EXPO}/send`, { method: 'POST', headers: headers(), body: JSON.stringify(part.map((m) => m.message)), signal: AbortSignal.timeout(15_000) });
    if (!r.ok) throw new Error(`Expo push HTTP ${r.status}`);
    const { data } = (await r.json()) as { data: { status: string; id?: string; details?: { error?: string } }[] };
    data.forEach((t, k) => {
      if (t.id) db.raw.prepare('INSERT OR IGNORE INTO receipts VALUES(?,?,?)').run(t.id, part[k]!.device, new Date().toISOString());
      if (t.details?.error === 'DeviceNotRegistered') drop(db, part[k]!.device);
    });
  }
}
const drop = (db: Db, id: string) => void db.raw.prepare('UPDATE devices SET push_token=NULL WHERE id=?').run(id);
export async function checkReceipts(db: Db) {
  const rows = db.raw.prepare('SELECT id, device FROM receipts LIMIT 300').all() as { id: string; device: string }[];
  if (!rows.length) return;
  const r = await fetch(`${EXPO}/getReceipts`, { method: 'POST', headers: headers(), body: JSON.stringify({ ids: rows.map((x) => x.id) }), signal: AbortSignal.timeout(15_000) });
  if (!r.ok) return;
  const { data } = (await r.json()) as { data: Record<string, { status: string; details?: { error?: string } }> };
  for (const x of rows) if (data[x.id]) { if (data[x.id]!.details?.error === 'DeviceNotRegistered') drop(db, x.device); db.raw.prepare('DELETE FROM receipts WHERE id=?').run(x.id); }
  db.raw.prepare('DELETE FROM receipts WHERE at < ?').run(new Date(Date.now() - 86_400_000).toISOString());
}

/* ---------- Live Activities iOS : APNs direct, le format ContentState est celui d'expo-widgets ---------- */
let jwt: { t: string; at: number } | undefined;
function apnsToken() {
  const { APNS_KEY, APNS_KEY_ID, APNS_TEAM_ID } = process.env;
  if (!APNS_KEY || !APNS_KEY_ID || !APNS_TEAM_ID) return;
  if (jwt && Date.now() - jwt.at < 40 * 60_000) return jwt.t;
  const b = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const head = `${b({ alg: 'ES256', kid: APNS_KEY_ID })}.${b({ iss: APNS_TEAM_ID, iat: Math.floor(Date.now() / 1000) })}`;
  const sig = createSign('SHA256').update(head).sign({ key: APNS_KEY.replace(/\\n/g, '\n'), dsaEncoding: 'ieee-p1363' }).toString('base64url');
  return (jwt = { t: `${head}.${sig}`, at: Date.now() }).t;
}
export const activityPayload = (m: Match, scorer?: string) => ({
  aps: {
    timestamp: Math.floor(Date.now() / 1000), event: m.status === 'finished' ? 'end' : 'update', 'stale-date': Math.floor(Date.now() / 1000) + 600,
    ...(m.status === 'finished' ? { 'dismissal-date': Math.floor(Date.now() / 1000) + 3600 } : {}),
    'content-state': { name: 'MatchActivity', props: JSON.stringify({ home: team(m.home).code, away: team(m.away).code, hs: m.score?.[0] ?? 0, as: m.score?.[1] ?? 0, minute: m.minute ?? 0, status: m.status, scorer: scorer ?? '' }) },
  },
});
export async function pushActivity(db: Db, m: Match, scorer?: string) {
  const token = apnsToken(), bundle = process.env.APNS_BUNDLE_ID ?? 'app.dragaolive';
  const rows = db.raw.prepare('SELECT id, activity_token FROM devices WHERE activity_token IS NOT NULL').all() as { id: string; activity_token: string }[];
  if (!token || !rows.length) return;
  const body = JSON.stringify(activityPayload(m, scorer));
  const c = http2.connect(process.env.APNS_SANDBOX ? 'https://api.sandbox.push.apple.com' : 'https://api.push.apple.com');
  c.on('error', () => {});
  try {
    await Promise.allSettled(rows.map((r) => new Promise<void>((ok, ko) => {
      const q = c.request({ ':method': 'POST', ':path': `/3/device/${r.activity_token}`, authorization: `bearer ${token}`, 'apns-topic': `${bundle}.push-type.liveactivity`, 'apns-push-type': 'liveactivity', 'apns-priority': '10' });
      q.setTimeout(10_000, () => q.close());
      q.on('response', (h) => { if (h[':status'] === 410 || h[':status'] === 400) db.raw.prepare('UPDATE devices SET activity_token=NULL WHERE id=?').run(r.id); });
      q.on('error', ko); q.on('close', () => ok()); q.resume(); q.end(body);
    })));
  } finally { c.close(); }
  if (m.status === 'finished') db.raw.exec('UPDATE devices SET activity_token=NULL');
}
