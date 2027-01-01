import type { Match, StandingRow } from './types.ts';
import { PORTO } from './teams.ts';
import { kickoff, lisbonDate } from './time.ts';

export type Outcome = 'W' | 'D' | 'L';
export const involves = (m: Match, id = PORTO) => m.home === id || m.away === id;
export const isLive = (m: Match) => m.status === 'live' || m.status === 'halftime';

export function outcome(m: Match, id = PORTO): Outcome | undefined {
  if (!m.score || m.status !== 'finished') return;
  const [f, a] = m.home === id ? m.score : [m.score[1], m.score[0]];
  return f > a ? 'W' : f < a ? 'L' : 'D';
}

/** Départage : points, différence, buts. Les critères officiels (confrontations directes) ne s'appliquent qu'en fin de saison. */
export function standings(matches: Match[]): StandingRow[] {
  const rows = new Map<string, StandingRow>();
  const row = (id: string) => rows.get(id) ?? rows.set(id, { pos: 0, team: id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }).get(id)!;
  for (const m of matches) {
    const h = row(m.home), a = row(m.away);
    if (m.status !== 'finished' || !m.score) continue;
    const [x, y] = m.score;
    h.p++; a.p++; h.gf += x; h.ga += y; a.gf += y; a.ga += x;
    if (x > y) { h.w++; a.l++; h.pts += 3; } else if (x < y) { a.w++; h.l++; a.pts += 3; } else { h.d++; a.d++; h.pts++; a.pts++; }
  }
  return [...rows.values()]
    .sort((a, b) => b.pts - a.pts || b.gf - b.ga - (a.gf - a.ga) || b.gf - a.gf || a.team.localeCompare(b.team))
    .map((r, i) => ({ ...r, pos: i + 1 }));
}

/** Dernière journée où chaque équipe a presque tout joué : on tolère un match manquant par journée, et on le dit. Base d'un classement calculé. */
export function completeThrough(league: Match[]): { round: number; gaps: number } {
  const open = new Map<number, number>();
  for (const m of league) open.set(+m.round, (open.get(+m.round) ?? 0) + (m.status === 'finished' ? 0 : 1));
  let round = 0, gaps = 0;
  for (const [r, n] of [...open].sort((a, b) => a[0] - b[0])) { if (n > 1) break; round = r; gaps += n; }
  return { round, gaps };
}

/** Un classement n'est fiable que si tous les matchs passés ont un score. */
export const missingResults = (matches: Match[]) => matches.filter((m) => m.status === 'unknown').length;

export const form = (matches: Match[], n = 5, id = PORTO) =>
  matches.filter((m) => involves(m, id) && outcome(m, id)).sort((a, b) => kickoff(b) - kickoff(a)).slice(0, n);

export function nextMatch(matches: Match[], now: number) {
  return matches.filter((m) => involves(m) && m.status === 'scheduled' && kickoff(m) > now - 3 * 3600_000).sort((a, b) => kickoff(a) - kickoff(b))[0];
}
export const lastMatch = (matches: Match[]) => form(matches, 1)[0];

export interface Record_ { p: number; w: number; d: number; l: number; gf: number; ga: number }
export function record(matches: Match[], id = PORTO): Record_ {
  const r: Record_ = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 };
  for (const m of matches) {
    const o = involves(m, id) && outcome(m, id);
    if (!o) continue;
    const [f, a] = m.home === id ? m.score! : [m.score![1], m.score![0]];
    r.p++; r.gf += f; r.ga += a; o === 'W' ? r.w++ : o === 'D' ? r.d++ : r.l++;
  }
  return r;
}
export const headToHead = (matches: Match[], rival: string) =>
  matches.filter((m) => involves(m) && involves(m, rival) && outcome(m)).sort((a, b) => kickoff(b) - kickoff(a));

export type HomeMode = 'live' | 'matchday' | 'announcement' | 'mercato' | 'normal';
/** Fenêtres indicatives : les dates exactes sont fixées chaque année par la FPF. */
export function inMercato(now: number) {
  const md = lisbonDate(now).slice(5);
  return (md >= '01-01' && md <= '02-02') || (md >= '07-01' && md <= '09-01');
}
export function homeMode(matches: Match[], news: { kind: string; publishedAt: string; section: string }[], now: number): HomeMode {
  if (matches.some((m) => involves(m) && isLive(m))) return 'live';
  const today = lisbonDate(now);
  if (matches.some((m) => involves(m) && m.date === today && m.status !== 'postponed')) return 'matchday';
  if (news.some((n) => n.kind === 'official' && n.section === 'first' && now - Date.parse(n.publishedAt) < 24 * 3600_000)) return 'announcement';
  return inMercato(now) ? 'mercato' : 'normal';
}
