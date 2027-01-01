import type { L10n, Section } from './types.ts';

export type Sound = 'crowd' | 'dragon' | 'drum' | 'whistle' | 'title' | 'default' | 'none';
export type Group = 'sport' | 'club' | 'shop';
export interface Category { id: string; group: Group; label: L10n; sound: Sound; on: boolean; critical?: boolean }
const c = (id: string, group: Group, pt: string, fr: string, en: string, sound: Sound, on = true): Category =>
  ({ id, group, label: { pt, fr, en }, sound, on });

export const CATEGORIES: Category[] = [
  c('kickoff', 'sport', 'Início do jogo', 'Coup d’envoi', 'Kick-off', 'drum'),
  c('lineup', 'sport', 'Onze oficial', 'Composition officielle', 'Official line-up', 'default'),
  c('goal', 'sport', 'Golo do FC Porto', 'But du FC Porto', 'FC Porto goal', 'crowd'),
  c('goal_against', 'sport', 'Golo sofrido', 'But encaissé', 'Goal conceded', 'default'),
  c('halftime', 'sport', 'Intervalo', 'Mi-temps', 'Half-time', 'default', false),
  c('fulltime', 'sport', 'Fim do jogo', 'Coup de sifflet final', 'Full-time', 'whistle'),
  c('red', 'sport', 'Cartão vermelho', 'Carton rouge', 'Red card', 'default'),
  c('var', 'sport', 'Decisão do VAR', 'Décision de la VAR', 'VAR decision', 'default', false),
  c('qualified', 'sport', 'Apuramento', 'Qualification', 'Qualification', 'dragon'),
  c('title', 'sport', 'Título conquistado', 'Titre remporté', 'Trophy won', 'title'),
  c('transfer', 'club', 'Transferências oficiais', 'Transferts officialisés', 'Confirmed transfers', 'dragon'),
  c('rumour', 'club', 'Rumores importantes', 'Rumeurs importantes', 'Major rumours', 'none', false),
  c('injury', 'club', 'Lesões', 'Blessures', 'Injuries', 'default'),
  c('contract', 'club', 'Renovações', 'Prolongations de contrat', 'Contract extensions', 'default'),
  c('statement', 'club', 'Declarações importantes', 'Déclarations importantes', 'Key statements', 'none', false),
  c('coach', 'club', 'Mudança de treinador', 'Changement d’entraîneur', 'Change of coach', 'dragon'),
  c('board', 'club', 'Comunicados da direção', 'Annonces de la direction', 'Board announcements', 'default', false),
  c('shirt', 'shop', 'Nova camisola', 'Nouveau maillot', 'New shirt', 'default', false),
  c('collection', 'shop', 'Nova coleção', 'Nouvelle collection', 'New collection', 'none', false),
  c('promo', 'shop', 'Promoções', 'Promotions', 'Sales', 'none', false),
  c('restock', 'shop', 'Regresso ao stock', 'Retour en stock', 'Back in stock', 'default', false),
  c('limited', 'shop', 'Edições limitadas', 'Éditions limitées', 'Limited editions', 'default', false),
  c('tickets', 'shop', 'Abertura da bilheteira', 'Ouverture de la billetterie', 'Ticket sales open', 'drum', false),
  c('seats', 'shop', 'Lugares disponíveis', 'Places disponibles', 'Seats available', 'default', false),
];

export interface NotifPrefs {
  enabled: Record<string, boolean>;
  sounds: Record<string, Sound>;
  quiet: { on: boolean; from: string; to: string; exceptGoals: boolean };
  /** IANA ; les heures silencieuses suivent le fuseau du téléphone */
  tz: string;
}
export const defaultPrefs = (tz = 'Europe/Lisbon'): NotifPrefs => ({
  enabled: Object.fromEntries(CATEGORIES.map((x) => [x.id, x.on])),
  sounds: Object.fromEntries(CATEGORIES.map((x) => [x.id, x.sound])),
  quiet: { on: true, from: '23:00', to: '08:00', exceptGoals: true }, tz,
});

export function inQuietHours(p: NotifPrefs, now: number): boolean {
  if (!p.quiet.on) return false;
  let t: string;
  try { t = new Intl.DateTimeFormat('en-GB', { timeZone: p.tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now); }
  catch { t = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now); }
  const { from, to } = p.quiet;
  return from <= to ? t >= from && t < to : t >= from || t < to;
}
export const MATCH_MOMENTS = ['kickoff', 'goal', 'goal_against', 'halftime', 'fulltime', 'red', 'var', 'qualified', 'title', 'lineup'];

export type Decision = { send: false } | { send: true; sound: Sound; channel: string };
export function decide(p: NotifPrefs, sections: Section[], category: string, section: Section, now: number): Decision {
  if (!p.enabled[category] || !sections.includes(section)) return { send: false };
  if (inQuietHours(p, now) && !(p.quiet.exceptGoals && MATCH_MOMENTS.includes(category))) return { send: false };
  const sound = p.sounds[category] ?? 'default';
  return { send: true, sound, channel: channelId(category, sound) };
}
/** Android fige le son d'un canal à sa création : un canal par couple catégorie + son. */
export const channelId = (category: string, sound: Sound) => `${category}.${sound}`;
