/** Identité des équipes. Aucun écusson : seulement un code et deux couleurs, rendus par l'app. */
export interface Team { id: string; name: string; short: string; code: string; c1: string; c2: string; aliases: string[] }
const t = (id: string, name: string, short: string, code: string, c1: string, c2: string, ...aliases: string[]): Team =>
  ({ id, name, short, code, c1, c2, aliases });

export const PORTO = 'porto';
export const TEAMS: Team[] = [
  t('porto', 'FC Porto', 'FC Porto', 'FCP', '#0B47C2', '#FFFFFF', 'Porto', 'Futebol Clube do Porto'),
  t('benfica', 'SL Benfica', 'Benfica', 'SLB', '#D3122E', '#FFFFFF', 'Sport Lisboa e Benfica', 'Benfica'),
  t('sporting', 'Sporting CP', 'Sporting', 'SCP', '#0A7A4B', '#FFFFFF', 'Sporting Clube de Portugal', 'Sporting', 'Sporting Lisbon'),
  t('braga', 'SC Braga', 'Braga', 'SCB', '#C51A2B', '#FFFFFF', 'Sporting Clube de Braga', 'Sporting Braga', 'Braga'),
  t('guimaraes', 'Vitória SC', 'Vitória SC', 'VSC', '#FFFFFF', '#15181C', 'Vitória Guimarães', 'Vitória SC Guimarães', 'Vitoria de Guimaraes', 'Guimaraes'),
  t('famalicao', 'FC Famalicão', 'Famalicão', 'FAM', '#1D4E9E', '#FFFFFF', 'Famalicao'),
  t('estoril', 'GD Estoril Praia', 'Estoril', 'EST', '#F4D21F', '#1B4DA0', 'Estoril Praia', 'Estoril'),
  t('gilvicente', 'Gil Vicente FC', 'Gil Vicente', 'GIL', '#CE1B2D', '#1C3F8F', 'Gil Vicente'),
  t('rioave', 'Rio Ave FC', 'Rio Ave', 'RAV', '#12824A', '#FFFFFF', 'Rio Ave'),
  t('moreirense', 'Moreirense FC', 'Moreirense', 'MOR', '#167A45', '#FFFFFF', 'Moreirense'),
  t('arouca', 'FC Arouca', 'Arouca', 'ARO', '#F2C51D', '#1D3F92', 'Arouca'),
  t('casapia', 'Casa Pia AC', 'Casa Pia', 'CPA', '#15181C', '#FFFFFF', 'Casa Pia'),
  t('estrela', 'Estrela da Amadora', 'Estrela', 'EAM', '#C41E33', '#0F7A45', 'CF Estrela da Amadora', 'Estrela', 'Estrela Amadora'),
  t('santaclara', 'CD Santa Clara', 'Santa Clara', 'STC', '#CF1F2F', '#FFFFFF', 'Santa Clara'),
  t('nacional', 'CD Nacional', 'Nacional', 'NAC', '#15181C', '#FFFFFF', 'Nacional', 'CD Nacional Madeira'),
  t('alverca', 'FC Alverca', 'Alverca', 'ALV', '#C9202F', '#1D3F92', 'Alverca'),
  t('maritimo', 'CS Marítimo', 'Marítimo', 'MAR', '#0E7A3E', '#C51F2D', 'Maritimo', 'CS Maritimo Madeira'),
  t('viseu', 'Académico de Viseu', 'Ac. Viseu', 'ACV', '#15181C', '#FFFFFF', 'Académico de Viseu FC', 'Academico Viseu'),
  t('tondela', 'CD Tondela', 'Tondela', 'TON', '#F0CB22', '#13743F', 'Tondela'),
  t('avs', 'AVS', 'AVS', 'AVS', '#C7202E', '#FFFFFF', 'AVS Futebol SAD'),
  t('slavia', 'Slavia Praha', 'Slavia', 'SLA', '#D1202E', '#FFFFFF', 'Slavia Prague'),
  t('torreense', 'SCU Torreense', 'Torreense', 'TOR', '#1F4FA3', '#C9202F', 'Torreense'),
  t('mafra', 'CD Mafra', 'Mafra', 'MAF', '#1A7A45', '#F2CF2A', 'Mafra'),
  t('paredes', 'USC Paredes', 'Paredes', 'PAR', '#C9202F', '#FFFFFF', 'Paredes'),
  t('uleiria', 'União de Leiria', 'U. Leiria', 'ULE', '#FFFFFF', '#C9202F', 'UD Leiria', 'U. Leiria'),
  t('mancity', 'Manchester City', 'Man. City', 'MCI', '#6CABDD', '#FFFFFF', 'Manchester City FC', 'Man City'),
  t('betis', 'Real Betis', 'Betis', 'BET', '#0B954F', '#FFFFFF', 'Real Betis Balompié', 'Betis'),
  t('psv', 'PSV', 'PSV', 'PSV', '#E31B23', '#FFFFFF', 'PSV Eindhoven'),
  t('napoli', 'SSC Napoli', 'Napoli', 'NAP', '#12A0D7', '#FFFFFF', 'Napoli'),
  t('feyenoord', 'Feyenoord', 'Feyenoord', 'FEY', '#E2001A', '#15181C', 'Feyenoord Rotterdam'),
  t('liverpool', 'Liverpool', 'Liverpool', 'LIV', '#C8102E', '#FFFFFF', 'Liverpool FC'),
  t('lask', 'LASK', 'LASK', 'LAS', '#15181C', '#FFFFFF', 'LASK Linz'),
];

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const index = new Map<string, string>();
for (const x of TEAMS) for (const n of [x.id, x.name, x.short, ...x.aliases]) index.set(norm(n), x.id);

/** Identifiant stable d'une équipe ; une équipe inconnue garde son nom, elle n'est jamais rapprochée au hasard. */
export function teamId(raw: string): string {
  const clean = raw.replace(/\s*\([A-Z]{3}\)\s*$/, '');
  return index.get(norm(clean)) ?? clean;
}
const byId = new Map(TEAMS.map((x) => [x.id, x]));
export function team(id: string): Team {
  return byId.get(id) ?? { id, name: id, short: id, code: norm(id).replace(/ /g, '').slice(0, 3).toUpperCase(), c1: '#7B8AAE', c2: '#FFFFFF', aliases: [] };
}
export { norm };
