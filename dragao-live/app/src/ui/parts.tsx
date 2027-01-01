import React from 'react';
import { StyleSheet, View } from 'react-native';
import { create } from 'zustand';
import { API, api } from '@/lib/api';
import { useData } from '@/lib/data';
import { useT, type Key } from '@/lib/i18n';
import { useStore } from '@/lib/store';
import type { Match, NewsItem, NewsKind, StandingRow } from '@shared/types';
import { outcome } from '@shared/stats';
import { team } from '@shared/teams';
import { kickoff } from '@shared/time';
import { TIMELINE } from '@shared/history';
import { go, Icon, Line, Note, Press, ScaleResult, Source, T, TeamMark } from './kit';
import { useTheme } from './theme';

export function MatchLine({ m, comp: showComp }: { m: Match; comp?: boolean }) {
  const { season } = useData(), { t, day, comp, at } = useT(), th = useTheme(), home = m.home === 'porto', rival = home ? m.away : m.home, o = outcome(m), neutral = m.competition === 'supertaca' || (m.competition === 'tacaliga' && /^(½|final|semi)/i.test(m.round));
  return <Line onPress={() => go(`/match/${m.id}`)}><TeamMark id={rival} s={36} /><View style={{ flex: 1 }}><T v="h3" numberOfLines={1}>{team(rival).short}</T><T v="small" soft numberOfLines={1}>{day(m.date, m.season === season ? undefined : { day: 'numeric', month: 'short', year: 'numeric' })} · {m.sideTbc ? t('side_tbc') : t(neutral ? 'neutral' : home ? 'home_side' : 'away_side')}{showComp ? ` · ${comp(m.competition, m.round)}` : ''}</T></View>
    {m.score && m.status !== 'scheduled' ? <T v="h1" style={{ fontSize: 30, lineHeight: 32 }}>{m.score[0]}–{m.score[1]}</T> : <T v="mid" soft>{m.status === 'unknown' ? '?' : at(m) ?? ''}</T>}
    {o ? <ScaleResult m={m} w={22} /> : <Icon n="next" s={18} c={th.soft} />}</Line>;
}
/** La pelage de la saison : 34 écailles en quinconce. */
export function SeasonSkin({ w }: { w: number }) {
  const { matches } = useData(), { t, day } = useT();
  const l = matches.filter((m) => m.competition === 'liga' && (m.home === 'porto' || m.away === 'porto')).sort((a, b) => +a.round - +b.round || kickoff(a) - kickoff(b));
  const cols = w > 560 ? 12 : 7, s = Math.min(w / (cols + 0.5), 62), rows = Math.ceil(l.length / cols), step = s * 0.800;
  const n = (o: string) => l.filter((m) => outcome(m) === o).length, label = (m: Match) => { const o = outcome(m); return o ? t(o === 'W' ? 'win' : o === 'D' ? 'draw' : 'loss') : t(m.status === 'unknown' ? 'unknown' : 'to_come'); };
  return <View><View style={{ height: rows * step + s * 0.420, width: s * (cols + 0.500), alignSelf: 'center' }}>{[...l.entries()].reverse().map(([i, m]) => { const r = Math.floor(i / cols), c = i % cols;
    return <Press key={m.id} accessibilityLabel={`${team(m.home).short} ${m.score ? m.score.join('–') : ''} ${team(m.away).short}, ${day(m.date)}, ${label(m)}`} onPress={() => go(`/match/${m.id}`)} style={{ position: 'absolute', left: c * s + (r % 2 ? s / 2 : 0), top: r * step }}><ScaleResult m={m} w={s} /></Press>; })}</View>
    <T v="h3" style={{ marginTop: 8 }}>{t('record_line', { w: n('W'), d: n('D'), l: n('L') })}</T></View>;
}
export function PartialTable() {
  const { partial, table, missing, standings } = useData(), { t, day } = useT(), th = useTheme();
  if (!standings && partial) { const max = partial.rows[0]!.pts;
    return <View>{partial.rows.slice(0, 5).map((r, i) => <View key={r.team} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}><T v="h2" style={{ width: 18 }}>{i + 1}</T><View style={{ flex: 1, height: 36, justifyContent: 'center' }}><View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${(r.pts / max) * 100}%`, backgroundColor: r.team === 'porto' ? th.royal : th.surface, borderRadius: 4 }} /><T v="h3" c={r.team === 'porto' ? '#FFF' : th.ink} style={{ paddingLeft: 12 }}>{team(r.team).short}</T></View><T v="h2" style={{ width: 36, textAlign: 'right' }}>{r.pts}</T></View>)}
      <Note>{t('table_partial')} {partial.source.name}, {day(partial.asOf, { day: 'numeric', month: 'long' })}.</Note></View>; }
  const k = Math.max(0, table.findIndex((r) => r.team === 'porto')); return <Table rows={table.slice(Math.max(0, Math.min(k - 2, table.length - 5)), Math.max(5, k + 3))} missing={missing} />;
}
export function Table({ rows, missing }: { rows: StandingRow[]; missing: number }) {
  const { t } = useT(), { gaps } = useData(), th = useTheme(), c = (x: React.ReactNode, b?: boolean, w = 34) => <T v={b ? 'h3' : 'small'} soft={!b} style={{ width: w, textAlign: 'right', fontVariant: ['tabular-nums'] }}>{x}</T>;
  return <View><View style={{ flexDirection: 'row', paddingVertical: 6, paddingHorizontal: 8 }}><View style={{ flex: 1 }} />{c(t('played'))}{c(t('won'))}{c(t('gd'), false, 42)}{c(t('pts'))}</View>
    {rows.map((r) => <View key={r.team} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: 8, borderRadius: 4, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: th.line, backgroundColor: r.team === 'porto' ? th.tint : undefined }}><T v="mid" style={{ width: 28 }}>{r.pos}</T><T v={r.team === 'porto' ? 'h3' : 'body'} numberOfLines={1} style={{ flex: 1 }}>{team(r.team).short}</T>{c(r.p)}{c(r.w)}{c(r.gf - r.ga > 0 ? `+${r.gf - r.ga}` : r.gf - r.ga, false, 42)}{c(r.pts, true)}</View>)}
    {missing > 0 && <Note>{gaps ? `${t('table_gaps', { n: gaps })} ` : ''}{t('table_missing', { n: missing - gaps })}</Note>}</View>;
}

const KIND: Record<NewsKind, Key> = { official: 'k_official', reliable: 'k_reliable', negotiation: 'k_negotiation', rumour: 'k_rumour', denied: 'k_denied', report: 'k_report' };
/** La forme porte le sens autant que la couleur : plein = officiel, contour = rapporté, pointillé = rumeur, barré = démenti. */
export function Kind({ k }: { k: NewsKind }) {
  const { t } = useT(), th = useTheme(), full = k === 'official', edge = k === 'rumour' || k === 'negotiation';
  if (k === 'report') return <T v="tag" soft>{t(KIND[k])}</T>;
  return <View style={{ alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, backgroundColor: full ? th.royal : k === 'reliable' ? th.tint : 'transparent', borderWidth: 1, borderStyle: k === 'rumour' ? 'dashed' : 'solid', borderColor: full ? th.royal : edge || k === 'denied' ? th.soft : th.tint }}><T v="tag" c={full ? '#FFF' : th.ink} style={k === 'denied' ? { textDecorationLine: 'line-through' } : undefined}>{t(KIND[k])}</T></View>;
}
export function NewsLine({ n, big, onBlue }: { n: NewsItem; big?: boolean; onBlue?: boolean }) {
  const { when, lang, t } = useT(), tr = useTranslations((s) => s.map[`${lang}:${n.id}`]), denied = n.kind === 'denied';
  return <Line onPress={() => go(`/news/${n.id}`)} style={{ alignItems: 'flex-start', paddingVertical: 14, ...(onBlue && { borderBottomWidth: 0 }) }}><View style={{ flex: 1, gap: 7 }}><T v={big ? 'h2' : 'h3'} c={onBlue ? '#FFF' : undefined} style={denied ? { textDecorationLine: 'line-through' } : undefined}>{tr?.title ?? n.title}</T><View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>{onBlue ? <T v="tag" c="#FFF">{t('official')}</T> : <Kind k={n.kind} />}<T v="tag" soft c={onBlue ? '#DCE6FF' : undefined}>{n.source}{n.related ? ` +${n.related.length}` : ''} · {when(n.publishedAt)}</T></View></View></Line>;
}
export const useTranslations = create<{ map: Record<string, { title: string; summary?: string } | undefined>; load: (l: NewsItem[], lang: string) => Promise<void> }>((set, get) => ({
  map: {}, load: async (l, lang) => {
    const ids = l.filter((n) => n.lang !== lang && !get().map[`${lang}:${n.id}`]).slice(0, 20).map((n) => n.id);
    if (!API || !ids.length) return;
    const r = await api.auth<Record<string, { title: string; summary?: string }>>('/v1/translate', 'POST', { ids, lang }, 45_000).catch(() => ({}));
    set({ map: { ...get().map, ...Object.fromEntries(Object.entries(r).map(([k, v]) => [`${lang}:${k}`, v])) } });
  } }));
export const useNews = () => { const { news } = useData(), s = useStore((x) => x.sections); return news.filter((n) => s.includes(n.section)); };

/** Événement du jour documenté ; à défaut, match de la même date dans les archives ; sinon la prochaine date. */
export function Today() {
  const { all, now } = useData(), { t, l, day, colon } = useT(), md = new Date(now).toISOString().slice(5, 10), y = new Date(now).getUTCFullYear();
  const dated = TIMELINE.filter((x) => x.date.length === 10), hit = dated.find((x) => x.date.slice(5) === md);
  const old = !hit && all.filter((m) => m.date.slice(5) === md && m.score && +m.date.slice(0, 4) < y).at(-1);
  if (old) return <MatchLine m={old} />;
  const x = hit ?? [...dated].sort((a, b) => a.date.slice(5).localeCompare(b.date.slice(5))).find((a) => a.date.slice(5) > md) ?? dated[0]!;
  return <Press onPress={() => go('/museum')} style={{ flexDirection: 'row', gap: 16, paddingVertical: 8 }}><T v="num" style={{ fontSize: 54, lineHeight: 52 }}>{x.date.slice(0, 4)}</T><View style={{ flex: 1, gap: 2 }}><T v="small" soft>{hit ? '' : `${t('next_anniv')}${colon}`}{day(x.date, { day: 'numeric', month: 'long' })}</T><T v="h3">{l(x.title)}{x.score ? `  ${x.score}` : ''}</T><T soft>{l(x.text)}</T></View></Press>;
}
