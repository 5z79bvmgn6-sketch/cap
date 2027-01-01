import { readFileSync } from 'node:fs';
import type { Match, MatchDetail, Player, StandingRow } from '../../shared/types.ts';
import { mergeMatches, settle } from '../../shared/openfootball.ts';
import { involves, isLive } from '../../shared/stats.ts';
import { kickoff } from '../../shared/time.ts';
import { PORTO } from '../../shared/teams.ts';
import type { Db } from './db.ts';
import * as P from './providers.ts';
import { fetchText } from './http.ts';
import { championAlert, matchAlerts, newsAlert, productAlerts, type Draft } from './alerts.ts';
import { checkReceipts, plan, pushActivity, send } from './push.ts';
import { applySupplement, SEASON, supplement } from './supplement.ts';

const ARCHIVE = ['2018-19', '2019-20', '2020-21', '2021-22', '2022-23', '2023-24', '2024-25', '2025-26'];
export function createIngest(db: Db, log: (m: string) => void = console.log) {
  const fd = process.env.FOOTBALL_DATA_KEY ? P.footballData(process.env.FOOTBALL_DATA_KEY) : undefined;
  const af = process.env.API_FOOTBALL_KEY ? P.apiFootball(process.env.API_FOOTBALL_KEY) : undefined;
  const feeds = (JSON.parse(readFileSync(new URL('../feeds.json', import.meta.url), 'utf8')) as P.Feed[]).filter((f) => f.enabled);

  /** Une source en panne n'arrête pas les autres et n'efface jamais ce qu'on sait déjà. */
  async function guard<T>(id: string, fn: () => Promise<T>): Promise<T | undefined> {
    try { const r = await fn(); db.sourceOk(id); return r; }
    catch (e) { db.sourceFail(id, e instanceof Error ? e.message : String(e)); log(`[${id}] ${e}`); }
  }
  async function notify(drafts: Draft[]) {
    const msgs = plan(db, drafts);
    if (msgs.length) await guard('expo-push', () => send(db, msgs));
  }
  const bigNews = (s: Match[]) => s.filter((m) => involves(m));

  async function matches() {
    const before = new Map(db.matches(SEASON).map((m) => [m.id, m]));
    let list = applySupplement(db.matches(SEASON));
    for (const [id, fn] of [['openfootball', () => P.openfootball(SEASON)], ['football-data', fd && (async () => [...await fd.league(), ...await fd.team()])], ['api-football', af && (() => af.season(+SEASON.slice(0, 4)))]] as const) {
      const r = fn && (await guard<Match[]>(id, fn as () => Promise<Match[]>));
      if (r) list = mergeMatches(list, r);
    }
    list = applySupplement(list).map((m) => settle(m, Date.now()));
    db.saveMatches(list);
    db.set('matchesAt', null);
    await notify(bigNews(list).flatMap((m) => matchAlerts(before.get(m.id), m)));
  }
  async function archive() {
    const have = new Set(db.matches().map((m) => m.season));
    for (const s of ARCHIVE) if (!have.has(s)) { const r = await guard('openfootball', () => P.openfootball(s)); if (r) db.saveMatches(r); }
  }
  async function tables() {
    if (!fd) return;
    const s = await guard('football-data', fd.standings); if (s) { db.set('standings', s satisfies StandingRow[]); await notify(championAlert(s, SEASON)); }
    const q = await guard('football-data', fd.squad); if (q?.length) db.set('squad', q satisfies Player[]);
  }

  /** Direct : seul API-Football le fournit. Sans clé, l'app affiche « direct indisponible ». */
  async function live() {
    if (!af) return;
    const list = db.matches(SEASON).filter((m) => involves(m));
    const now = Date.now();
    const soon = list.filter((m) => isLive(m) || (m.status !== 'finished' && m.status !== 'postponed' && Math.abs(kickoff(m) - now) < 3.5 * 3600_000));
    if (!soon.length) return;
    const got = await guard('api-football', () => af.season(+SEASON.slice(0, 4)));
    for (const target of soon) {
      const next = got?.find((m) => m.id === target.id); if (!next) continue;
      const old = db.detail(target.id);
      const det = await guard<MatchDetail>('api-football', () => af.detail(next.ext, next.id));
      const { ext: _, ...m } = next;
      db.saveMatches([m]); if (det) db.saveDetail(det);
      await notify(matchAlerts(target, m, old, det ?? old));
      if (isLive(m) || isLive(target)) await guard('apns', () => pushActivity(db, m, det?.events.filter((e) => e.team === PORTO && e.type === 'goal').at(-1)?.player));
    }
  }
  async function news() {
    const first = db.news(1).length === 0;
    if (first) db.addNews(supplement.news);
    for (const f of feeds) {
      const items = await guard(`rss:${f.id}`, () => P.fetchFeed(f));
      const fresh = items ? db.addNews(items) : [];
      // Premier passage ou vieux article : on l'enregistre sans réveiller personne.
      if (!first) await notify(fresh.filter((n) => Date.now() - Date.parse(n.publishedAt) < 6 * 3600_000).flatMap((n) => newsAlert(n) ?? []));
    }
  }
  async function shop() {
    const url = process.env.SHOP_FEED_URL; if (!url) return;
    const items = await guard('shop', async () => P.parseMerchant(await fetchText(url)));
    if (!items?.length) return;
    const old = new Map(db.products().map((p) => [p.id, p]));
    db.saveProducts(items);
    await notify(items.flatMap((p) => productAlerts(old.get(p.id), p, old.size > 0)));
  }
  /** Cadence adaptée : rapide autour d'un match, lente sinon. Jamais deux exécutions simultanées d'une même tâche. */
  function start() {
    const stops: (() => void)[] = [];
    const every = (ms: () => number, fn: () => Promise<void>) => {
      let t: NodeJS.Timeout, off = false;
      const run = async () => { try { await fn(); } catch (e) { log(`tâche : ${e}`); } if (!off) t = setTimeout(run, ms()); };
      void run(); stops.push(() => { off = true; clearTimeout(t); });
    };
    const near = () => db.matches(SEASON).some((m) => involves(m) && (isLive(m) || Math.abs(kickoff(m) - Date.now()) < 3 * 3600_000));
    every(() => 30 * 60_000, async () => { await matches(); await tables(); await archive(); });
    every(() => (near() ? 20_000 : 10 * 60_000), live);
    every(() => 5 * 60_000, news);
    every(() => 30 * 60_000, shop);
    every(() => 15 * 60_000, () => checkReceipts(db));
    return () => stops.forEach((s) => s());
  }
  return { matches, archive, tables, live, news, shop, start, capabilities: { live: !!af, standings: !!fd, shop: !!process.env.SHOP_FEED_URL } };
}
