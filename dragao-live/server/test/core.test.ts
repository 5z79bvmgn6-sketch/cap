import test from 'node:test';
import assert from 'node:assert/strict';
import { parseOpenfootball, mergeMatches, settle } from '../../shared/openfootball.ts';
import { completeThrough, homeMode, missingResults, nextMatch, outcome, record, standings } from '../../shared/stats.ts';
import { kickoff } from '../../shared/time.ts';
import { HONOURS, QUIZ, TIMELINE, countTitles, titlesSince } from '../../shared/history.ts';
import { defaultPrefs, decide, inQuietHours } from '../../shared/notifications.ts';
import type { Match, NewsItem } from '../../shared/types.ts';
import { canonicalUrl, classify, cluster, newsId } from '../src/news.ts';
import { championAlert, matchAlerts, newsAlert, productAlerts } from '../src/alerts.ts';
import { parseFeed, parseMerchant } from '../src/providers.ts';
import { applySupplement, supplement } from '../src/supplement.ts';
import { readFileSync } from 'node:fs';

const NOW = Date.parse('2027-01-01T05:00:00Z');
const snap = JSON.parse(readFileSync(new URL('../../app/src/data/snapshot.json', import.meta.url), 'utf8')) as { matches: Match[]; archive: Match[] };
const M = (o: Partial<Match>): Match => ({ id: 'm', season: '2026-27', competition: 'liga', round: '1', date: '2027-01-10', time: '20:30', home: 'porto', away: 'braga', status: 'scheduled', source: { name: 't' }, ...o });
const N = (o: Partial<NewsItem>): NewsItem => ({ id: newsId(o.url ?? 'https://x.pt/a'), title: 't', url: 'https://x.pt/a', lang: 'pt', source: 'X', tier: 2, publishedAt: '2026-12-30T10:00:00Z', section: 'first', kind: 'report', topic: 'general', ...o });

test('les 88 titres se recomptent', () => {
  assert.equal(countTitles(), 88);
  assert.deepEqual(HONOURS.map((h) => h.years.length), [31, 20, 25, 4, 1, 2, 2, 1, 2]);
  for (const h of HONOURS) assert.equal(new Set(h.years).size, h.years.length);
  assert.equal(countTitles(titlesSince(2000)), 43);
  for (const q of QUIZ) { assert.ok(TIMELINE.some((t) => t.id === q.ref)); assert.ok(q.a[q.ok]); }
});
test('les scores relevés recoupent les totaux publiés', () => {
  const liga = snap.matches.filter((m) => m.competition === 'liga');
  const until = (d: string) => record(liga.filter((m) => m.date <= d));
  const pts = (d: string) => { const r = until(d); return r.w * 3 + r.d; };
  assert.equal(pts('2026-12-06'), 37); assert.equal(pts('2026-12-14'), 40); assert.equal(pts('2026-12-24'), 43); assert.equal(pts('2026-12-31'), 46);
  assert.equal(until('2026-12-24').gf, 38);
  assert.equal(until('2026-12-31').l, 0);
});
test('un score absent reste absent', () => {
  const raw = { matches: [{ round: 'Matchday 1', date: '2026-12-01', time: '20:00', team1: 'FC Porto', team2: 'Rio Ave FC' }, { round: 'Matchday 2', date: '2026-12-02', team1: 'FC Porto', team2: 'FC Arouca', score: [0, 0] as [number, number] }] };
  const [a, b] = parseOpenfootball(raw, '2026-27', 'liga', NOW);
  assert.equal(a!.status, 'unknown'); assert.equal(a!.score, undefined); assert.equal(outcome(a!), undefined);
  assert.equal(outcome(b!), 'D');
  assert.equal(missingResults([a!, b!]), 1);
  assert.equal(settle(M({}), NOW).status, 'scheduled');
});
test('une source muette n’efface pas un score connu', () => {
  const k = M({ status: 'finished', score: [2, 1] });
  assert.deepEqual(mergeMatches([k], [M({ status: 'unknown' })])[0]!.score, [2, 1]);
  assert.equal(mergeMatches([M({})], [k]).length, 1);
});
test('applySupplement est idempotent', () => { const a = applySupplement(snap.matches); assert.equal(applySupplement(a).length, a.length); });
test('heure de Lisbonne, été et hiver', () => {
  assert.equal(new Date(kickoff({ date: '2027-01-05', time: '20:15' })).toISOString(), '2027-01-05T20:15:00.000Z');
  assert.equal(new Date(kickoff({ date: '2026-08-09', time: '18:00' })).toISOString(), '2026-08-09T17:00:00.000Z');
});
test('prochain match et mode d’accueil', () => {
  assert.equal(nextMatch(snap.matches, NOW)!.home, 'benfica');
  assert.equal(homeMode(snap.matches, [], NOW), 'mercato');
  assert.equal(homeMode(snap.matches, [], Date.parse('2027-01-05T10:00:00Z')), 'matchday');
  assert.equal(homeMode([M({ status: 'live' })], [], NOW), 'live');
  assert.equal(homeMode([], [{ kind: 'official', section: 'first', publishedAt: new Date(NOW - 1000).toISOString() }], NOW), 'announcement');
  assert.equal(homeMode([], [], Date.parse('2026-11-01T10:00:00Z')), 'normal');
});
test('classement', () => { const t = standings([M({ status: 'finished', score: [1, 0] }), M({ id: 'n', status: 'unknown' })]); assert.deepEqual(t.map((r) => [r.team, r.pts]), [['porto', 3], ['braga', 0]]); });

test('doublons : paramètres de suivi, AMP, même événement', () => {
  assert.equal(canonicalUrl('http://www.record.pt/x/?utm_source=a&id=2#z'), canonicalUrl('https://record.pt/x?id=2'));
  const l = cluster([
    N({ url: 'https://a.pt/1', title: 'FC Porto confirma a contratação de João Silva ao Farense', tier: 2, kind: 'reliable' }),
    N({ url: 'https://a.pt/1?utm_medium=x', title: 'FC Porto confirma a contratação de João Silva ao Farense' }),
    N({ url: 'https://fcporto.pt/2', title: 'João Silva contratado ao Farense', tier: 1, kind: 'official', source: 'FC Porto', publishedAt: '2026-12-30T12:00:00Z' }),
    N({ url: 'https://b.pt/3', title: 'Hóquei em patins: vitória em Barcelos', section: 'hockey' }),
    N({ url: 'https://b.pt/4', title: 'Samu marca três ao Rio Ave' }),
  ]);
  assert.equal(l.length, 3);
  const g = l.find((x) => x.related)!;
  assert.equal(g.source, 'FC Porto'); assert.equal(g.related!.length, 1);
});
test('rumeur, fiable, démenti, officiel', () => {
  const k = (t: string, tier: 1 | 2 | 3) => classify(t, '', tier);
  assert.equal(k('Avançado apontado ao FC Porto no mercado de janeiro', 2).kind, 'rumour');
  assert.equal(k('FC Porto negoceia reforço para a defesa', 2).kind, 'negotiation');
  assert.equal(k('SAD do FC Porto desmente transferência', 2).kind, 'denied');
  assert.equal(k('Reforço assina até 2030', 1).kind, 'official');
  assert.notEqual(k('Oficial: reforço assina pelo FC Porto', 2).kind, 'official');
  assert.equal(k('Andebol: FC Porto vence', 2).section, 'handball');
  assert.equal(newsAlert(N({ topic: 'transfer', kind: 'rumour' }))!.category, 'rumour');
  assert.equal(newsAlert(N({ topic: 'transfer', kind: 'reliable' }))!.category, 'rumour');
  assert.equal(newsAlert(N({ topic: 'transfer', kind: 'official' }))!.category, 'transfer');
  assert.equal(newsAlert(N({ topic: 'transfer', kind: 'denied' })), undefined);
});
test('alertes de match', () => {
  const c = (a: Match | undefined, b: Match) => matchAlerts(a, b).map((x) => x.category);
  const live = M({ status: 'live', score: [0, 0], minute: 1 });
  assert.deepEqual(c(undefined, live), []);
  assert.deepEqual(c(M({}), live), ['kickoff']);
  assert.deepEqual(c(live, M({ status: 'live', score: [1, 0], minute: 12 })), ['goal']);
  assert.deepEqual(c(live, M({ status: 'live', score: [0, 1] })), ['goal_against']);
  assert.deepEqual(c(M({ home: 'braga', away: 'porto', status: 'live', score: [0, 0] }), M({ home: 'braga', away: 'porto', status: 'live', score: [0, 2] })), ['goal', 'goal']);
  assert.deepEqual(c(M({ status: 'live', score: [1, 0] }), live), ['var']);
  assert.deepEqual(c(live, M({ status: 'finished', score: [1, 0] })), ['goal', 'fulltime']);
  assert.deepEqual(c(M({ status: 'unknown' }), M({ status: 'finished', score: [1, 0] })), []);
});
test('préférences et heures silencieuses', () => {
  const p = defaultPrefs('Europe/Paris'), night = Date.parse('2027-01-01T23:30:00Z'), day = Date.parse('2027-01-01T12:00:00Z');
  assert.ok(inQuietHours(p, night)); assert.ok(!inQuietHours(p, day));
  assert.equal(decide(p, ['first'], 'transfer', 'first', night).send, false);
  assert.equal(decide(p, ['first'], 'goal', 'first', night).send, true);
  assert.equal(decide(p, ['first'], 'injury', 'hockey', day).send, false);
  p.enabled.goal = false; assert.equal(decide(p, ['first'], 'goal', 'first', day).send, false);
});
test('flux RSS : filtre, extrait court, article non daté ignoré', () => {
  const f = { id: 'r', name: 'R', url: '', tier: 2 as const, lang: 'pt', enabled: true, filter: true };
  const x = (t: string, d: string, date = '<pubDate>Wed, 30 Dec 2026 10:00:00 GMT</pubDate>') => `<item><title><![CDATA[${t}]]></title><link>https://r.pt/${encodeURIComponent(t)}</link><description>${d}</description>${date}</item>`;
  const r = parseFeed(`<rss><channel>${x('FC Porto vence', 'palavra '.repeat(60))}${x('Benfica vence', 'outro')}${x('FC Porto sem data', '', '')}</channel></rss>`, f);
  assert.equal(r.length, 1); assert.ok(r[0]!.summary!.length <= 180);
});
test('flux boutique', () => {
  const [p] = parseMerchant('<rss><channel><item><g:id>1</g:id><title>Camisola</title><g:price>90.00 EUR</g:price><g:sale_price>70.00 EUR</g:sale_price><g:availability>in stock</g:availability><link>https://s</link></item></channel></rss>');
  assert.equal(p!.salePrice, 70); assert.ok(p!.available);
});
test('le relevé cite une source partout', () => { for (const m of supplement.matches) assert.ok(m.source.url); });

test('le classement calculé s’arrête à la dernière journée complète', () => {
  const m = (round: string, status: string) => ({ round, status }) as never;
  assert.deepEqual(completeThrough([m('1', 'finished'), m('2', 'finished'), m('3', 'unknown'), m('3', 'unknown'), m('4', 'finished')]), { round: 2, gaps: 0 });
  assert.deepEqual(completeThrough([m('1', 'finished'), m('2', 'unknown'), m('2', 'finished')]), { round: 2, gaps: 1 });
  assert.deepEqual(completeThrough([]), { round: 0, gaps: 0 });
});

test('chaque interrupteur de notification a un déclencheur', () => {
  const cats = (a: { category: string }[]) => a.map((x) => x.category);
  const end = (o: Partial<Match>) => cats(matchAlerts(M({ status: 'live', score: [0, 0], ...o }), M({ status: 'finished', score: [1, 0], ...o })));
  assert.ok(end({ competition: 'tacaliga', round: '½' }).includes('qualified'));
  assert.ok(end({ competition: 'taca', round: 'Final' }).includes('title'));
  assert.ok(!end({}).some((x) => x === 'title' || x === 'qualified'));
  assert.ok(!end({ competition: 'tacaliga', round: '½', score: [1, 1] }).includes('qualified'));
  const row = (team: string, p: number, pts: number) => ({ pos: 1, team, p, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts });
  assert.equal(championAlert([row('porto', 33, 80), row('benfica', 33, 76)], 's').length, 1);
  assert.equal(championAlert([row('porto', 33, 80), row('benfica', 33, 77)], 's').length, 0);
  const P = (title: string) => ({ id: 'a', title, price: 10, currency: 'EUR', available: true, url: 'https://x.pt' });
  assert.deepEqual(cats(productAlerts(undefined, P('Camisola Principal'))), ['shirt']);
  assert.deepEqual(cats(productAlerts(undefined, P('Casaco'))), ['collection']);
  assert.deepEqual(cats(productAlerts(undefined, P('Cachecol edição limitada'))), ['limited']);
  assert.deepEqual(productAlerts(undefined, P('Casaco'), false), []);
  assert.equal(newsAlert(N({ title: 'Farioli garante foco total', topic: 'general' }))!.category, 'statement');
  assert.equal(newsAlert(N({ title: 'Ainda há bilhetes para domingo', section: 'tickets', kind: 'official' }))!.category, 'seats');
});

test('le classement relevé est cohérent : victoires = défaites, buts marqués = encaissés', () => {
  const r = supplement.standing.rows, sum = (k: 'w' | 'l' | 'gf' | 'ga') => r.reduce((n, x) => n + x[k], 0);
  assert.equal(r.length, 18); assert.equal(sum('w'), sum('l')); assert.equal(sum('gf'), sum('ga'));
  assert.ok(r.every((x) => x.w * 3 + x.d === x.pts && x.w + x.d + x.l === x.p));
  const us = record(snap.matches.filter((m) => m.competition === 'liga')), porto = r.find((x) => x.team === 'porto')!;
  assert.deepEqual([us.p, us.w, us.gf, us.ga], [porto.p, porto.w, porto.gf, porto.ga]);
});
