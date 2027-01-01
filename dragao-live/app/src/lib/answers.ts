import type { L10n, Match } from '@shared/types';
import { countTitles, HONOURS_SOURCE, titlesSince } from '@shared/history';
import { headToHead, record } from '@shared/stats';
import { team } from '@shared/teams';
import type { useT } from './i18n';
import type { useData } from './data';

type D = ReturnType<typeof useData>; type U = ReturnType<typeof useT>;
const L = (pt: string, fr: string, en: string): L10n => ({ pt, fr, en });
/** Réponses calculées sur le téléphone à partir des données affichées : rien n'est généré. */
export const ANSWERS: { q: L10n; a: (d: D, u: U) => { text: string; sources: { name: string; url?: string }[] } }[] = [
  { q: L('Quais são os próximos jogos?', 'Quels sont les prochains matchs ?', 'What are the next matches?'), a: (d, u) => { const l = d.ours.filter((m) => m.status === 'scheduled').slice(0, 4), f = (m: Match) => `${u.day(m.date)}${m.time ? ` ${u.at(m)}` : ''}${u.colon}${team(m.home).short} – ${team(m.away).short} (${u.comp(m.competition, m.round)})${m.tentative ? ` · ${u.t('tentative').toLowerCase()}` : ''}`; return { text: l.map(f).join('\n'), sources: l.map((m) => m.source) }; } },
  { q: L('Quantos títulos desde 2000?', 'Combien de titres depuis 2000 ?', 'How many titles since 2000?'), a: (_, u) => { const l = titlesSince(2000); return { text: `${countTitles(l)}, ${{ pt: 'de um total de', fr: 'sur un total de', en: 'out of' }[u.lang]} ${countTitles()}.\n${l.map((h) => `${h.years.length} × ${u.l(h.name)}`).join('\n')}`, sources: [HONOURS_SOURCE] }; } },
  { q: L('Como está a época?', 'Comment se passe la saison ?', 'How is the season going?'), a: (d, u) => { const l = d.ours.filter((m) => m.competition === 'liga'), r = record(l); return { text: u.l(L(`${r.w * 3 + r.d} pontos em ${r.p} jogos no campeonato: ${r.w} vitórias, ${r.d} empates, ${r.l} derrotas, ${r.gf} golos marcados e ${r.ga} sofridos.`, `${r.w * 3 + r.d} points en ${r.p} matchs de championnat : ${r.w} victoires, ${r.d} nuls, ${r.l} défaites, ${r.gf} buts marqués et ${r.ga} encaissés.`, `${r.w * 3 + r.d} points from ${r.p} league matches: ${r.w} wins, ${r.d} draws, ${r.l} defeats, ${r.gf} scored and ${r.ga} conceded.`)), sources: l.filter((m) => m.score).slice(-3).map((m) => m.source) }; } },
  { q: L('Porto contra Benfica, desde 2018?', 'Porto contre Benfica, depuis 2018 ?', 'Porto against Benfica since 2018?'), a: (d, u) => { const h = headToHead(d.all, 'benfica'), r = record(h); return { text: `${u.t('h2h_since')}${u.colon}${u.t('record_line', { w: r.w, d: r.d, l: r.l })}, ${r.gf}–${r.ga}.\n${h.slice(0, 3).map((m) => `${u.day(m.date, { day: 'numeric', month: 'short', year: 'numeric' })}${u.colon}${team(m.home).short} ${m.score!.join('–')} ${team(m.away).short}`).join('\n')}`, sources: [{ name: 'openfootball', url: 'https://github.com/openfootball/football.json' }] }; } },
  { q: L('Que se diz do mercado?', 'Que dit-on du mercato ?', 'What’s the transfer news?'), a: (d, u) => { const l = d.news.filter((n) => n.topic === 'transfer').slice(0, 4); return { text: l.length ? l.map((n) => `${n.title} (${n.source}, ${u.when(n.publishedAt)})`).join('\n') : u.t('mercato_none'), sources: l.map((n) => ({ name: n.source, url: n.url })) }; } },
];
