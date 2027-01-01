process.env.NODE_ENV = 'test'; delete process.env.ANTHROPIC_API_KEY;
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildApi } from '../src/api.ts';
import { openDb } from '../src/db.ts';
import { plan } from '../src/push.ts';
import { matchAlerts } from '../src/alerts.ts';
import { supplement } from '../src/supplement.ts';
import { defaultPrefs } from '../../shared/notifications.ts';

const db = openDb(':memory:');
db.saveMatches(supplement.matches); db.addNews(supplement.news);
const app = await buildApi(db, { live: false, standings: false, shop: false });
const reg = async () => { const d = (await app.inject({ method: 'POST', url: '/v1/devices' })).json(); return { ...d, h: { authorization: `Device ${d.id}:${d.secret}` } }; };
const prefs = { sections: ['first'], notif: defaultPrefs() };

test('bootstrap', async () => { const r = (await app.inject('/v1/bootstrap')).json(); assert.ok(r.matches.length && r.news.length && r.collectedAt); assert.equal(r.capabilities.assistant, false); });
test('accès refusé sans secret valide', async () => {
  const d = await reg();
  for (const a of [undefined, 'Device x:y', `Device ${d.id}:faux`]) assert.equal((await app.inject({ url: '/v1/me', headers: a ? { authorization: a } : {} })).statusCode, 401);
  assert.equal((db.raw.prepare('SELECT secret FROM devices WHERE id=?').get(d.id) as any).secret === d.secret, false);
});
test('préférences synchronisées, entrée invalide rejetée, effacement', async () => {
  const d = await reg();
  const put = (payload: object) => app.inject({ method: 'PUT', url: '/v1/me', headers: d.h, payload });
  assert.equal((await put({ lang: 'fr', prefs, state: { shirts: [1] } })).statusCode, 200);
  assert.deepEqual((await app.inject({ url: '/v1/me', headers: d.h })).json().state, { shirts: [1] });
  assert.equal((await put({ lang: 'de', prefs })).statusCode, 400);
  assert.equal((await put({ lang: 'fr', prefs, pushToken: 'x' })).statusCode, 400);
  await app.inject({ method: 'DELETE', url: '/v1/me', headers: d.h });
  assert.equal((await app.inject({ url: '/v1/me', headers: d.h })).statusCode, 401);
});
test('une alerte part une seule fois, dans la bonne langue, avec le bon son', async () => {
  const d = await reg();
  await app.inject({ method: 'PUT', url: '/v1/me', headers: d.h, payload: { lang: 'fr', prefs, pushToken: 'ExponentPushToken[abc]' } });
  const m = { ...supplement.matches[0]!, home: 'porto', away: 'braga', status: 'live' as const, score: [0, 0] as [number, number] };
  const a = matchAlerts(m, { ...m, score: [1, 0], minute: 9 });
  const first = plan(db, a); assert.equal(first.length, 1);
  const x = first[0]!.message as any; assert.match(x.title, /BUUUT/); assert.equal(x.sound, 'crowd.wav'); assert.equal(x.channelId, 'goal.crowd');
  assert.equal(plan(db, a).length, 0);
});
test('assistant indisponible sans clé', async () => { const d = await reg(); const r = await app.inject({ method: 'POST', url: '/v1/assistant', headers: d.h, payload: { lang: 'fr', messages: [{ role: 'user', content: 'Salut' }] } }); assert.equal(r.statusCode, 503); });
test('vote fermé hors délai', async () => { const d = await reg(); const r = await app.inject({ method: 'PUT', url: `/v1/votes/${supplement.matches[0]!.id}`, headers: d.h, payload: { player: 'p9' } }); assert.equal(r.statusCode, 409); });
test.after(() => app.close());
