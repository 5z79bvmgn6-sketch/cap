import { readFileSync } from 'node:fs';
import type { Match, NewsItem, PartialStanding, Player, SourceRef } from '../../shared/types.ts';
import { matchId } from '../../shared/openfootball.ts';
import { PORTO } from '../../shared/teams.ts';
import { newsId } from './news.ts';

const raw = JSON.parse(readFileSync(new URL('../../data/supplement.json', import.meta.url), 'utf8'));
export const SEASON = '2026-27';

export const supplement = {
  collectedAt: raw.collectedAt as string,
  matches: [
    ...raw.results.map((r: any): Match => ({ id: matchId(SEASON, 'liga', r.home, r.away), season: SEASON, competition: 'liga', round: '', status: 'finished', ...r })),
    ...raw.fixtures.map(({ venueUnknown, ...r }: any): Match => ({
      id: matchId(SEASON, r.competition, r.home, r.away, r.round), season: SEASON, status: "scheduled", ...r, sideTbc: venueUnknown })),
  ] as Match[],
  standing: raw.standing as PartialStanding,
  squadSource: raw.squadSource as SourceRef,
  squad: (Object.entries(raw.squad) as [Player['pos'], [number, string][]][]).flatMap(([pos, l]) => l.map(([number, name]): Player => ({ id: `p${number}`, number, name, pos }))),
  news: raw.news.map((n: any): NewsItem => ({ id: newsId(n.url), ...n })) as NewsItem[],
};
/** Les lignes du relevé n'ont pas de journée : on garde celle du calendrier. */
export function applySupplement(list: Match[]): Match[] {
  const s = new Map(supplement.matches.map((m) => [m.id, m]));
  const out = list.map((m) => { const e = s.get(m.id); if (!e) return m; s.delete(m.id); return m.score ? m : { ...m, ...e, round: m.round }; });
  return [...out, ...s.values()];
}
export { PORTO };
