import type { StandingRow, Lang, Match, MatchDetail, NewsItem, Product, Section } from '../../shared/types.ts';
import { PORTO, team } from '../../shared/teams.ts';
import { outcome } from '../../shared/stats.ts';

export interface Alert { key: string; category: string; section: Section; title: string; body: string; path: string; device?: string }
type Draft = Omit<Alert, 'title' | 'body'> & { text: Record<Lang, [string, string]> };
export const render = (d: Draft, l: Lang): Alert => { const { text, ...r } = d; return { ...r, title: text[l][0], body: text[l][1] }; };

/** Ce qui a changé entre deux relevés. Les clés rendent chaque alerte unique : un redémarrage ne renvoie rien. */
export function matchAlerts(prev: Match | undefined, next: Match, before?: MatchDetail, after?: MatchDetail): Draft[] {
  if (!prev) return []; // première découverte : pas d'alerte rétroactive
  const out: Draft[] = [];
  const path = `/match/${next.id}`;
  const h = team(next.home).short, a = team(next.away).short;
  const [x, y] = next.score ?? [0, 0];
  const line = `${h} ${x}-${y} ${a}`;
  const add = (k: string, category: string, text: Draft['text']) => out.push({ key: `${next.id}:${k}`, category, section: 'first', path, text });
  const playing = (s: Match['status']) => s === 'live' || s === 'halftime';

  if (prev.status === 'scheduled' && playing(next.status)) add('ko', 'kickoff', { pt: ['Começou', `${h} – ${a}`], fr: ['C’est parti', `${h} – ${a}`], en: ['Kick-off', `${h} – ${a}`] });
  if (playing(next.status) || (playing(prev.status) && next.status === 'finished')) {
    const isHome = next.home === PORTO;
    const mine = isHome ? 0 : 1, [px, py] = prev.score ?? [0, 0], p = [px, py], n = [x, y];
    const scorer = after?.events.filter((e) => ['goal', 'penalty', 'own_goal'].includes(e.type)).at(-1);
    const fresh = scorer && !before?.events.some((e) => e.id === scorer.id) ? scorer : undefined;
    const min = fresh?.minute ?? next.minute;
    const by = fresh?.player ? ` · ${fresh.player}` : '';
    const at = min ? ` (${min}’)` : '';
    for (let i = p[mine]! + 1; i <= n[mine]!; i++) add(`g${i}`, 'goal', { pt: ['GOLO DO PORTO!', `${line}${by}${at}`], fr: ['BUUUT DE PORTO !', `${line}${by}${at}`], en: ['PORTO GOAL!', `${line}${by}${at}`] });
    for (let i = p[1 - mine]! + 1; i <= n[1 - mine]!; i++) add(`c${i}`, 'goal_against', { pt: ['Golo sofrido', `${line}${at}`], fr: ['But encaissé', `${line}${at}`], en: ['Goal conceded', `${line}${at}`] });
    // But annulé : le score recule.
    if (n[mine]! < p[mine]! || n[1 - mine]! < p[1 - mine]!) add(`var-${x}-${y}-${min ?? ''}`, 'var', { pt: ['Golo anulado', line], fr: ['But refusé', line], en: ['Goal disallowed', line] });
  }
  if (prev.status === 'live' && next.status === 'halftime') add('ht', 'halftime', { pt: ['Intervalo', line], fr: ['Mi-temps', line], en: ['Half-time', line] });
  if (playing(prev.status) && next.status === 'finished') add('ft', 'fulltime', { pt: ['Final', line], fr: ['Terminé', line], en: ['Full-time', line] });
  // Élimination directe sur un match : la victoire suffit à conclure. Aux tirs au but, le score est nul : on n'affirme rien.
  if (playing(prev.status) && outcome(next) === 'W') {
    const final = /^final$/i.test(next.round), single = ['taca', 'tacaliga', 'supertaca'].includes(next.competition);
    if (next.competition === 'supertaca' || (final && next.competition !== 'liga')) add('title', 'title', { pt: ['O troféu é nosso', line], fr: ['Le trophée est à nous', line], en: ['The trophy is ours', line] });
    else if (single && !/group|grupo|league/i.test(next.round)) add('through', 'qualified', { pt: ['Porto apurado', line], fr: ['Porto est qualifié', line], en: ['Porto are through', line] });
  }
  if (after) {
    const seen = new Set(before?.events.map((e) => e.id));
    for (const e of after.events) if (!seen.has(e.id)) {
      const who = `${e.player ?? team(e.team).short} (${e.minute}’)`;
      if (e.type === 'red') add(`r${e.id}`, 'red', { pt: ['Cartão vermelho', who], fr: ['Carton rouge', who], en: ['Red card', who] });
      if (e.type === 'var') add(`v${e.id}`, 'var', { pt: ['Decisão do VAR', `${e.detail ?? ''} ${who}`.trim()], fr: ['Décision de la VAR', `${e.detail ?? ''} ${who}`.trim()], en: ['VAR decision', `${e.detail ?? ''} ${who}`.trim()] });
    }
    const mine = (d?: MatchDetail) => d?.lineups.find((l) => l.team === PORTO && l.official && l.start.length === 11);
    const xi = mine(after);
    if (xi && !mine(before) && (next.status === 'scheduled' || playing(next.status))) { const s = xi.start.map((p) => p.name).join(', '); add('xi', 'lineup', { pt: ['Onze oficial', s], fr: ['Composition officielle', s], en: ['Official line-up', s] }); }
  }
  return out;
}

/** Titre de champion : acquis quand plus personne ne peut rejoindre Porto, même en gagnant tout. */
export function championAlert(rows: StandingRow[], season: string, games = 34): Draft[] {
  const us = rows.find((r) => r.team === PORTO);
  if (!us || rows.length < 2 || !rows.every((r) => r.team === PORTO || r.pts + 3 * (games - r.p) < us.pts)) return [];
  return [{ key: `champion:${season}`, category: 'title', section: 'first', path: '/table', text: { pt: ['Porto campeão!', `${us.pts} pontos, já ninguém chega lá.`], fr: ['Porto champion !', `${us.pts} points, plus personne ne peut revenir.`], en: ['Porto are champions!', `${us.pts} points, nobody can catch them.`] } }];
}

const HEAD: Record<string, Record<Lang, string>> = {
  transfer: { pt: 'Oficial', fr: 'Officiel', en: 'Official' }, rumour: { pt: 'Rumor não confirmado', fr: 'Rumeur non confirmée', en: 'Unconfirmed rumour' },
  injury: { pt: 'Lesão', fr: 'Blessure', en: 'Injury' }, contract: { pt: 'Renovação', fr: 'Prolongation', en: 'Contract extension' },
  coach: { pt: 'Treinador', fr: 'Entraîneur', en: 'Coach' }, board: { pt: 'Direção', fr: 'Direction', en: 'Board' }, statement: { pt: 'Declarações', fr: 'Déclarations', en: 'Statements' }, seats: { pt: 'Lugares disponíveis', fr: 'Places disponibles', en: 'Seats available' },
  tickets: { pt: 'Bilheteira', fr: 'Billetterie', en: 'Tickets' },
};
const SEATS = /lugares|últimos bilhetes|ainda há bilhetes|disponíveis|seats|places/i, SAID = /[«“"].{8,}[»”"]|\b(garante|afirma|assume|diz que|admite|says|déclare|assure)\b/i;
/** « Transferts officialisés » exige une source officielle ; tout le reste passe par la catégorie Rumeurs. */
export function newsAlert(n: NewsItem): Draft | undefined {
  const off = n.kind === 'official';
  const cat = n.section === 'tickets' && off ? (SEATS.test(n.title) ? 'seats' : 'tickets') : n.topic === 'transfer' ? (off ? 'transfer' : 'rumour')
    : n.topic === 'contract' ? (off ? 'contract' : 'rumour') : n.topic === 'injury' && n.kind !== 'rumour' ? 'injury'
    : n.topic === 'coach' && off ? 'coach' : n.topic === 'board' && off ? 'board' : n.tier < 3 && SAID.test(n.title) ? 'statement' : undefined;
  if (!cat || n.kind === 'denied') return;
  const t = (l: Lang): [string, string] => [HEAD[cat]![l], `${n.title} — ${n.source}`];
  return { key: `news:${n.id}`, category: cat, section: n.section, path: `/news/${n.id}`, text: { pt: t('pt'), fr: t('fr'), en: t('en') } };
}

/** `known` : le catalogue avait déjà été lu. Sinon tout paraîtrait nouveau. */
export function productAlerts(prev: Product | undefined, p: Product, known = true): Draft[] {
  const is = p.salePrice ?? p.price, was = prev ? prev.salePrice ?? prev.price : is, out: Draft[] = [];
  const day = new Date().toISOString().slice(0, 10);
  const mk = (k: string, category: string, pt: string, fr: string, en: string, b = p.title) => out.push({ key: `shop:${p.id}:${k}:${day}`, category, section: 'shop', path: '/shop', text: { pt: [pt, b], fr: [fr, b], en: [en, b] } });
  if (!prev) {
    if (!known) return [];
    const s = `${p.title} ${p.category ?? ''}`;
    if (/edição limitada|limited|édition limitée/i.test(s)) mk('new', 'limited', 'Edição limitada', 'Édition limitée', 'Limited edition');
    else if (/camisola|jersey|shirt|maillot/i.test(s)) mk('new', 'shirt', 'Nova camisola', 'Nouveau maillot', 'New shirt');
    else mk('new', 'collection', 'Novidade na loja', 'Nouveauté en boutique', 'New in the shop');
    return out;
  }
  if (is < was) mk('price', 'promo', 'Baixou de preço', 'Baisse de prix', 'Price drop', `${p.title} : ${was} → ${is} ${p.currency}`);
  if (!prev.available && p.available) mk('stock', 'restock', 'De volta ao stock', 'De retour en stock', 'Back in stock');
  return out;
}
export type { Draft };
