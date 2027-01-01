import type { CompetitionId, Match } from './types.ts';
import { teamId, PORTO } from './teams.ts';
import { kickoff } from './time.ts';

export const OPENFOOTBALL = 'https://raw.githubusercontent.com/openfootball/football.json/master';
const SRC = { name: 'openfootball', url: 'https://github.com/openfootball/football.json' };

type Pair = [number, number];
interface RawMatch { round: string; date: string; time?: string; team1: string; team2: string; score?: Pair | { ft?: Pair; ht?: Pair } }

const isPair = (v: unknown): v is Pair => Array.isArray(v) && v.length === 2 && v.every((n) => Number.isInteger(n) && n >= 0);

/** Statut déduit : sans score, trois heures après le coup d'envoi, le résultat est « non reçu », pas « 0-0 ». */
export function settle(m: Match, now: number): Match {
  if (m.score && m.status !== 'live' && m.status !== 'halftime') return { ...m, status: 'finished' };
  if (m.status === 'scheduled' || m.status === 'unknown') {
    const end = kickoff(m) + (m.time ? 3 : 12) * 3600_000;
    return { ...m, status: now > end ? 'unknown' : 'scheduled' };
  }
  return m;
}

export function parseOpenfootball(json: { matches: RawMatch[] }, season: string, competition: CompetitionId, now = Date.now()): Match[] {
  return json.matches.map((r) => {
    const s = r.score;
    const ft = isPair(s) ? s : s && isPair(s.ft) ? s.ft : undefined;
    const ht = s && !Array.isArray(s) && isPair(s.ht) ? s.ht : undefined;
    const home = teamId(r.team1), away = teamId(r.team2);
    return settle({
      id: matchId(season, competition, home, away, r.round), season, competition, round: r.round.replace(/^Matchday /, ''),
      date: r.date, time: r.time, home, away, status: 'scheduled', score: ft, ht, source: SRC,
      venue: home === PORTO ? 'Estádio do Dragão' : undefined,
    }, now);
  });
}

/** En championnat une affiche est unique par saison : l'identifiant survit à un report. */
export function matchId(season: string, c: CompetitionId, home: string, away: string, round = ''): string {
  const k = `${season}-${c}-${home}-${away}`;
  return (c === 'liga' ? k : `${k}-${round}`).replace(/[^A-Za-z0-9-]+/g, '_').toLowerCase();
}

/** Fusionne deux jeux : un score connu n'est jamais effacé par une source qui l'ignore. */
export function mergeMatches(base: Match[], extra: Match[]): Match[] {
  const out = new Map(base.map((m) => [m.id, m]));
  for (const e of extra) {
    const b = out.get(e.id);
    if (!b) { out.set(e.id, e); continue; }
    const live = e.status === 'live' || e.status === 'halftime';
    if (b.score && !e.score) out.set(e.id, { ...b, time: b.time ?? e.time, venue: b.venue ?? e.venue });
    else if (e.score || live || e.time) out.set(e.id, { ...b, ...clean(e) });
  }
  return [...out.values()].sort((a, b) => kickoff(a) - kickoff(b));
}
const clean = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
