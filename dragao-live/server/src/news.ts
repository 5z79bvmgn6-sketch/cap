import { createHash } from 'node:crypto';
import type { NewsItem, NewsKind, NewsTopic, Section } from '../../shared/types.ts';
import { norm } from '../../shared/teams.ts';

export const newsId = (url: string) => createHash('sha256').update(canonicalUrl(url)).digest('hex').slice(0, 16);

/** Même article partagé avec des paramètres de suivi = même article. */
export function canonicalUrl(raw: string): string {
  try {
    const u = new URL(raw);
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid|ref$|ref_|cmp|at_|xtor)/i.test(k)) u.searchParams.delete(k);
    u.hash = ''; u.protocol = 'https:';
    u.hostname = u.hostname.replace(/^(www|m|amp)\./, '');
    u.pathname = u.pathname.replace(/\/amp\/?$/, '').replace(/\/+$/, '');
    return u.toString();
  } catch { return raw.trim(); }
}

const has = (s: string, re: RegExp) => re.test(s);
const DENIED = /\b(desment|nega\b|negou|nao ha qualquer|falso|dement|denies|denied)/;
const RUMOUR = /\b(rumor|apontado|na mira|interesse|sondou|segundo a imprensa|pode estar|estara|na rota|alvo|cobica|linked|target|piste)/;
const NEGOT = /\b(negoc[ie]|acordo proximo|proposta|conversacoes|em vias de|talks|pourparlers)/;
const TRANSFER = /\b(reforco|transferenc|mercado|contrata|emprest|cedid|assina|transfer|mercato|signing|loan|janela)/;
const INJURY = /\b(lesao|lesiona|lesoes|boletim clinico|injur|blessure|operad)/;
const CONTRACT = /\b(renov|prolong|contrato ate)/;
const COACH = /\b(treinador|farioli|tecnico)\b/;
const BOARD = /\b(villas-?boas|sad|direcao|presidente|assembleia geral|relatorio e contas)\b/;
const MATCH = /\b(jornada|golo|vence|empata|perde|derrota|vitoria|onze|resultado|classico)/;

const SECTIONS: [Section, RegExp][] = [
  ['women', /\b(feminin|liga bpi)/], ['b', /\b(fc porto b|equipa b)\b/], ['youth', /\b(sub-?\d\d|juniores|juvenis|youth league|formacao)\b/],
  ['hockey', /\b(hoquei)/], ['handball', /\b(andebol|handball)/], ['basket', /\b(basquet|basket)/],
  ['other', /\b(natacao|bilhar|voleibol|ciclismo|boxe|futsal)/], ['museum', /\bmuseu/], ['foundation', /\bfundacao/],
  ['finance', /\b(relatorio e contas|obrigacionista|passivo|lucro|prejuizo)/], ['tickets', /\b(bilhete|bilheteira)/], ['shop', /\b(fc porto store|camisola alternativa|novo equipamento)/],
];

/** Le rang de la source borne la qualification : seul le club ou une instance peut produire « officiel ». */
export function classify(title: string, summary: string, tier: 1 | 2 | 3): { section: Section; topic: NewsTopic; kind: NewsKind } {
  const s = norm(`${title} ${summary}`).replace(/ b /g, ' b ');
  const section = SECTIONS.find(([, re]) => re.test(s))?.[0] ?? 'first';
  const topic: NewsTopic = has(s, INJURY) ? 'injury' : has(s, CONTRACT) ? 'contract' : has(s, TRANSFER) ? 'transfer'
    : has(s, MATCH) ? 'match' : has(s, COACH) ? 'coach' : has(s, BOARD) ? 'board' : 'general';
  let kind: NewsKind = tier === 1 ? 'official' : tier === 2 ? 'report' : 'rumour';
  if (tier > 1) {
    if (has(s, DENIED)) kind = 'denied';
    else if (topic === 'transfer' || topic === 'contract') kind = has(s, RUMOUR) ? 'rumour' : has(s, NEGOT) ? 'negotiation' : tier === 2 ? 'reliable' : 'rumour';
  }
  return { section, topic, kind };
}

const STOP = new Set('a o e de do da dos das em no na nos nas um uma para por com que se ao aos as os fc porto the of in to le la les des du et dragoes dragao liga'.split(' '));
const tokens = (t: string) => new Set(norm(t).split(' ').filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.slice(0, 6)));
export function similarity(a: string, b: string): number {
  const A = tokens(a), B = tokens(b);
  if (!A.size || !B.size) return 0;
  let n = 0; for (const x of A) if (B.has(x)) n++;
  return n / Math.min(A.size, B.size) * (n >= 3 ? 1 : 0.5);
}

const RANK: Record<NewsKind, number> = { official: 5, denied: 4, reliable: 3, report: 3, negotiation: 2, rumour: 1 };
/** Un événement = un article principal + ses reprises. Un fait officiel prend toujours la tête du groupe. */
export function cluster(items: NewsItem[], hours = 36): NewsItem[] {
  const seen = new Set<string>();
  const groups: NewsItem[][] = [];
  for (const it of [...items].sort((a, b) => a.publishedAt.localeCompare(b.publishedAt))) {
    const key = canonicalUrl(it.url);
    if (seen.has(key)) continue;
    seen.add(key);
    const t = Date.parse(it.publishedAt);
    const g = groups.find((x) => x[0]!.section === it.section && t - Date.parse(x.at(-1)!.publishedAt) < hours * 3600_000
      && (norm(x[0]!.title) === norm(it.title) || similarity(x[0]!.title, it.title) >= 0.6));
    g ? g.push(it) : groups.push([it]);
  }
  return groups.map((g) => {
    const [head, ...rest] = [...g].sort((a, b) => RANK[b.kind] - RANK[a.kind] || a.tier - b.tier || a.publishedAt.localeCompare(b.publishedAt));
    return rest.length ? { ...head!, related: rest.map(({ source, url, title, publishedAt, kind }) => ({ source, url, title, publishedAt, kind })) } : head!;
  }).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
