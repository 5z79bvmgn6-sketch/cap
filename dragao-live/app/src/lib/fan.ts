import type { L10n, Match } from '@shared/types';
import { outcome } from '@shared/stats';
import type { useStore } from './store';

/** 3 points pour le score exact, 1 pour l'issue. Un match sans résultat reçu ne compte pas. */
export function score(p: [number, number], m: Match) {
  if (!m.score || m.status !== 'finished') return;
  const [a, b] = m.score; return p[0] === a && p[1] === b ? 3 : Math.sign(p[0] - p[1]) === Math.sign(a - b) ? 1 : 0;
}
export const points = (p: Record<string, [number, number]>, all: Match[]) => all.reduce((n, m) => n + (p[m.id] ? score(p[m.id]!, m) ?? 0 : 0), 0);
type S = ReturnType<typeof useStore.getState>;
export function badges(s: S, all: Match[]): { id: string; mark: string; name: L10n; on: boolean }[] {
  const seen = all.filter((m) => s.attended.includes(m.id)), b = (id: string, mark: string, on: boolean, pt: string, fr: string, en: string) => ({ id, mark, on, name: { pt, fr, en } });
  return [
    b('first', '1', seen.length >= 1, 'Primeira bancada', 'Première tribune', 'First stand'), b('ten', '10', seen.length >= 10, 'Dez jogos', 'Dix matchs', 'Ten matches'), b('classico', 'C', seen.some((m) => [m.home, m.away].includes('benfica')), 'Clássico ao vivo', 'Clássico en vrai', 'Clássico in person'),
    b('away', 'F', seen.some((m) => m.away === 'porto'), 'Fora de casa', 'En déplacement', 'Away day'), b('wins', 'V', seen.filter((m) => outcome(m) === 'W').length >= 5, 'Amuleto', 'Porte-bonheur', 'Lucky charm'), b('exact', '=', all.some((m) => s.predictions[m.id] && score(s.predictions[m.id]!, m) === 3), 'Resultado exato', 'Score exact', 'Exact score'),
    b('quiz', '?', s.quizBest === 10, 'Sabe tudo', 'Incollable', 'Knows it all'), b('shirts', '5', s.shirts.length >= 5, 'Cinco camisolas', 'Cinq maillots', 'Five shirts'), b('invicta', 'I', s.sections.length >= 6, 'Clube inteiro', 'Tout le club', 'The whole club'),
  ];
}
