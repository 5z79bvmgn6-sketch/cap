/** Fabrique l'instantané embarqué dans l'app : données réelles et datées, utilisées au premier lancement hors connexion. */
import { writeFileSync } from 'node:fs';
import { mergeMatches } from '../../shared/openfootball.ts';
import { involves } from '../../shared/stats.ts';
import { openfootball } from './providers.ts';
import { applySupplement, SEASON, supplement } from './supplement.ts';

const seasons = ['2018-19', '2019-20', '2020-21', '2021-22', '2022-23', '2023-24', '2024-25', '2025-26'];
const [now, ...old] = await Promise.all([SEASON, ...seasons].map(openfootball));
const out = {
  collectedAt: supplement.collectedAt, season: SEASON, capabilities: { live: false, standings: false, shop: false, assistant: false },
  matches: mergeMatches(applySupplement(now!), []), archive: old.flat().filter((m) => involves(m)), standings: null, partial: supplement.standing,
  squad: { asOf: supplement.collectedAt, source: supplement.squadSource, players: supplement.squad }, news: supplement.news,
};
const path = new URL('../../app/src/data/snapshot.json', import.meta.url);
writeFileSync(path, JSON.stringify(out));
console.log(out.matches.length, 'matchs de la saison,', out.archive.length, 'en archives');
