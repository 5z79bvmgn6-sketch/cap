import { XMLParser } from 'fast-xml-parser';
import type { Absence, CompetitionId, EventType, Lineup, Match, MatchDetail, MatchStatus, NewsItem, Player, Product, StandingRow } from '../../shared/types.ts';
import { matchId, OPENFOOTBALL, parseOpenfootball, settle } from '../../shared/openfootball.ts';
import { PORTO, teamId, norm } from '../../shared/teams.ts';
import { lisbonDate, lisbonOffset } from '../../shared/time.ts';
import { fetchJson, fetchText } from './http.ts';
import { classify, newsId } from './news.ts';

const lisbonParts = (iso: string) => {
  const t = Date.parse(iso);
  return { date: lisbonDate(t), time: new Date(t + lisbonOffset(t)).toISOString().slice(11, 16) };
};
const seasonOf = (date: string) => { const y = +date.slice(0, 4), s = +date.slice(5, 7) >= 7 ? y : y - 1; return `${s}-${String(s + 1).slice(2)}`; };

/* ---------- openfootball : gratuit, domaine public, différé ---------- */
export const openfootball = async (season: string) =>
  parseOpenfootball(await fetchJson(`${OPENFOOTBALL}/${season}/pt.1.json`), season, 'liga');

/* ---------- football-data.org : gratuit avec clé, scores différés, effectif ---------- */
const FD = 'https://api.football-data.org/v4';
const FD_TEAM = 503;
const FD_COMP: Record<string, CompetitionId> = { PPL: 'liga', CL: 'ucl', EL: 'uel' };
const FD_STATUS: Record<string, MatchStatus> = { SCHEDULED: 'scheduled', TIMED: 'scheduled', IN_PLAY: 'live', PAUSED: 'halftime', FINISHED: 'finished', AWARDED: 'finished', POSTPONED: 'postponed', SUSPENDED: 'postponed', CANCELLED: 'postponed' };
export function footballData(key: string) {
  const h = { 'X-Auth-Token': key };
  const src = { name: 'football-data.org', url: 'https://www.football-data.org' };
  const map = (m: any): Match => {
    const { date, time } = lisbonParts(m.utcDate);
    const season = seasonOf(date), competition = FD_COMP[m.competition?.code] ?? 'other';
    const home = teamId(m.homeTeam.name ?? '?'), away = teamId(m.awayTeam.name ?? '?');
    const ft = m.score?.fullTime, ht = m.score?.halfTime, round = String(m.matchday ?? m.stage ?? '');
    return settle({ id: matchId(season, competition, home, away, round), season, competition, round, date, time, home, away,
      status: FD_STATUS[m.status] ?? 'scheduled', score: ft?.home != null ? [ft.home, ft.away] : undefined, ht: ht?.home != null ? [ht.home, ht.away] : undefined, source: src }, Date.now());
  };
  return {
    league: async () => (await fetchJson<any>(`${FD}/competitions/PPL/matches`, h)).matches.map(map) as Match[],
    team: async () => (await fetchJson<any>(`${FD}/teams/${FD_TEAM}/matches`, h)).matches.map(map) as Match[],
    standings: async (): Promise<StandingRow[]> => (await fetchJson<any>(`${FD}/competitions/PPL/standings`, h)).standings[0].table.map((r: any) => ({
      pos: r.position, team: teamId(r.team.name), p: r.playedGames, w: r.won, d: r.draw, l: r.lost, gf: r.goalsFor, ga: r.goalsAgainst, pts: r.points })),
    squad: async (): Promise<Player[]> => (await fetchJson<any>(`${FD}/teams/${FD_TEAM}`, h)).squad.map((p: any) => ({
      id: `fd${p.id}`, name: p.name, number: p.shirtNumber ?? undefined, nationality: p.nationality, birth: p.dateOfBirth,
      pos: /keeper/i.test(p.position) ? 'GK' : /back|defen/i.test(p.position) ? 'DF' : /midfield/i.test(p.position) ? 'MF' : 'FW' })),
  };
}

/* ---------- API-Football : payant pour le direct complet (événements, compositions, statistiques) ---------- */
const AF = 'https://v3.football.api-sports.io';
const AF_TEAM = 212;
const AF_COMP: Record<number, CompetitionId> = { 94: 'liga', 96: 'taca', 97: 'tacaliga', 550: 'supertaca', 2: 'ucl', 3: 'uel', 848: 'uecl' };
const AF_STATUS = (s: string): MatchStatus => ['FT', 'AET', 'PEN', 'AWD', 'WO'].includes(s) ? 'finished' : s === 'HT' ? 'halftime'
  : ['1H', '2H', 'ET', 'BT', 'P', 'LIVE', 'INT'].includes(s) ? 'live' : ['PST', 'CANC', 'ABD', 'SUSP'].includes(s) ? 'postponed' : 'scheduled';
const STAT: Record<string, string> = { 'Ball Possession': 'possession', 'Total Shots': 'shots', 'Shots on Goal': 'on_target', expected_goals: 'xg', 'Corner Kicks': 'corners', Fouls: 'fouls', Offsides: 'offsides', 'Passes %': 'pass_pct', 'Goalkeeper Saves': 'saves' };
const numOrNull = (v: unknown) => { const n = parseFloat(String(v ?? '')); return Number.isFinite(n) ? n : null; };

export const afEvent = (type: string, detail: string): EventType | undefined => {
  if (type === 'Goal') return /own/i.test(detail) ? 'own_goal' : /missed/i.test(detail) ? 'missed_penalty' : /penalty/i.test(detail) ? 'penalty' : 'goal';
  if (type === 'Card') return /red|second yellow/i.test(detail) ? 'red' : 'yellow';
  if (/subst/i.test(type)) return 'sub';
  if (/var/i.test(type)) return 'var';
};
export function apiFootball(key: string) {
  const src = { name: 'API-Football', url: 'https://www.api-football.com' };
  const call = async (path: string): Promise<any[]> => {
    const r = await fetchJson<any>(`${AF}${path}`, { 'x-apisports-key': key });
    const err = r.errors && (Array.isArray(r.errors) ? r.errors : Object.values(r.errors));
    if (err?.length) throw new Error(String(err[0]));
    return r.response;
  };
  const map = (f: any): Match & { ext: number } => {
    const { date, time } = lisbonParts(f.fixture.date);
    const season = `${f.league.season}-${String(f.league.season + 1).slice(2)}`, competition = AF_COMP[f.league.id] ?? 'other';
    const home = teamId(f.teams.home.name), away = teamId(f.teams.away.name);
    const round = String(f.league.round ?? '').replace(/^Regular Season - /, '');
    return { ext: f.fixture.id, ...settle({ id: matchId(season, competition, home, away, round), season, competition, round, date, time, home, away,
      status: AF_STATUS(f.fixture.status.short), minute: f.fixture.status.elapsed ?? undefined, venue: f.fixture.venue?.name ?? undefined,
      score: f.goals.home != null ? [f.goals.home, f.goals.away] : undefined, ht: f.score?.halftime?.home != null ? [f.score.halftime.home, f.score.halftime.away] : undefined, source: src }, Date.now()) };
  };
  return {
    season: async (y: number) => (await call(`/fixtures?team=${AF_TEAM}&season=${y}`)).map(map),
    live: async () => (await call(`/fixtures?team=${AF_TEAM}&live=all`)).map(map),
    detail: async (ext: number, id: string): Promise<MatchDetail> => {
      const [fx, inj] = await Promise.all([call(`/fixtures?id=${ext}`), call(`/injuries?fixture=${ext}`).catch(() => [])]);
      const f = fx[0];
      if (!f) throw new Error('match introuvable');
      const H = f.statistics?.find((s: any) => teamId(s.team.name) === teamId(f.teams.home.name)), A = f.statistics?.find((s: any) => s !== H);
      const ratings = new Map<number, number>();
      for (const t of f.players ?? []) for (const p of t.players) { const r = numOrNull(p.statistics?.[0]?.games?.rating); if (r) ratings.set(p.player.id, r); }
      const pl = (x: any) => ({ id: String(x.player.id), name: x.player.name, number: x.player.number ?? undefined, pos: x.player.pos ?? undefined, rating: ratings.get(x.player.id) });
      return {
        matchId: id, updatedAt: new Date().toISOString(), source: src, shots: [],
        events: (f.events ?? []).flatMap((e: any, i: number) => {
          const type = afEvent(e.type, e.detail ?? ''); if (!type) return [];
          return [{ id: `${e.time.elapsed}-${type}-${e.player?.id ?? i}`, minute: e.time.elapsed, extra: e.time.extra ?? undefined, type, team: teamId(e.team.name), player: e.player?.name ?? undefined, related: e.assist?.name ?? undefined, detail: e.detail }];
        }),
        stats: Object.entries(STAT).flatMap(([k, key]) => {
          const g = (s: any) => numOrNull(s?.statistics?.find((x: any) => x.type === k)?.value);
          const home = g(H), away = g(A); return home == null && away == null ? [] : [{ key, home, away }];
        }),
        lineups: (f.lineups ?? []).map((l: any): Lineup => ({ team: teamId(l.team.name), formation: l.formation ?? undefined, official: true, start: l.startXI.map(pl), bench: l.substitutes.map(pl) })),
        absences: inj.map((x: any): Absence => ({ player: x.player.name, team: teamId(x.team.name), detail: x.player.reason, kind: /suspen|card/i.test(x.player.reason) ? 'suspension' : x.player.type === 'Questionable' ? 'doubt' : 'injury' })),
      };
    },
  };
}

/* ---------- Flux RSS / Atom ---------- */
export interface Feed { id: string; name: string; url: string; tier: 1 | 2 | 3; lang: string; enabled: boolean; /** ne garder que ce qui concerne le FC Porto */ filter: boolean }
const xml = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@', processEntities: true, htmlEntities: true });
const text = (v: any): string => String(v?.['#text'] ?? v ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const arr = <T,>(v: T | T[] | undefined): T[] => (v == null ? [] : Array.isArray(v) ? v : [v]);
const ABOUT = /\b(fc porto|f c porto|dragoes|dragao|portistas?|azuis e brancos|farioli|villas boas)\b/;

export function parseFeed(body: string, f: Feed): NewsItem[] {
  const d = xml.parse(body);
  const items = arr<any>(d.rss?.channel?.item ?? d.feed?.entry ?? d['rdf:RDF']?.item);
  return items.flatMap((i): NewsItem[] => {
    const title = text(i.title);
    const link = typeof i.link === 'string' ? i.link : arr<any>(i.link).find((l) => !l['@rel'] || l['@rel'] === 'alternate')?.['@href'] ?? text(i.guid);
    const at = Date.parse(text(i.pubDate ?? i.published ?? i.updated ?? i['dc:date']));
    // Sans titre, lien ou date lisible, l'article n'est pas datable donc pas publié.
    if (!title || !/^https?:\/\//.test(link) || !Number.isFinite(at) || at > Date.now() + 3600_000) return [];
    const full = text(i.description ?? i.summary);
    if (f.filter && !ABOUT.test(norm(`${title} ${full}`))) return [];
    // Extrait très court + lien : on renvoie le lecteur chez l'éditeur, on ne republie pas l'article.
    const summary = full.length > 180 ? `${full.slice(0, 177).replace(/\s\S*$/, '')}…` : full;
    return [{ id: newsId(link), title, summary: summary || undefined, url: link, lang: f.lang, source: f.name, tier: f.tier, publishedAt: new Date(at).toISOString(), ...classify(title, full, f.tier) }];
  });
}
export const fetchFeed = async (f: Feed) => parseFeed(await fetchText(f.url, {}, { max: 3_000_000 }), f);

/* ---------- Boutique : flux produit au format Google Merchant, fourni par le partenaire ---------- */
export function parseMerchant(body: string): Product[] {
  const d = xml.parse(body);
  const money = (v: any) => { const m = text(v).match(/([\d.]+)\s*([A-Z]{3})?/); return m ? { n: +m[1]!, c: m[2] ?? 'EUR' } : undefined; };
  return arr<any>(d.rss?.channel?.item ?? d.feed?.entry).flatMap((i): Product[] => {
    const g = (k: string) => i[`g:${k}`] ?? i[k]; const p = money(g('price')); const id = text(g('id'));
    if (!id || !p) return [];
    return [{ id, title: text(g('title')), price: p.n, salePrice: money(g('sale_price'))?.n, currency: p.c, available: /^in.?stock$/i.test(text(g('availability'))), url: text(g('link')), image: text(g('image_link')) || undefined, category: text(g('product_type')) || undefined }];
  });
}
export { PORTO };
