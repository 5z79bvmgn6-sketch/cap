import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { router } from 'expo-router';
import { API, api } from '@/lib/api';
import { useData } from '@/lib/data';
import { useT, type Key } from '@/lib/i18n';
import { toggle, useStore } from '@/lib/store';
import { MatchBoard } from '@/ui/hero';
import { Block, Chip, Chips, FormLine, Icon, Line, Note, open, Press, Screen, Shirt, Source, Sub, T } from '@/ui/kit';
import { MatchLine } from '@/ui/parts';
import { Night } from '@/ui/stadium';
import { useTheme } from '@/ui/theme';
import type { Match, MatchDetail, MatchEvent } from '@shared/types';
import { form, headToHead, isLive, record } from '@shared/stats';
import { kickoff } from '@shared/time';
import { team } from '@shared/teams';

type Tab = 'before' | 'during' | 'after';
export default function MatchCenter() {
  const { id } = useLocalSearchParams<{ id: string }>(), d = useData(), { t, comp, day, at } = useT(), i = useSafeAreaInsets(), m = d.find(id);
  const [det, setDet] = useState<MatchDetail>(), live = !!m && isLive(m), [tab, setTab] = useState<Tab>();
  useEffect(() => { if (!API || !m) return; const get = () => void api.get<MatchDetail>(`/v1/matches/${encodeURIComponent(m.id)}`).then(setDet).catch(() => {}); get(); if (!live) return; const x = setInterval(get, 20_000); return () => clearInterval(x); }, [m?.id, live]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m) return <Sub title={t('not_found')}>{null}</Sub>;
  const cur: Tab = tab ?? (live ? 'during' : m.status === 'finished' || m.status === 'unknown' ? 'after' : 'before');
  return <Screen title={`${team(m.home).short} – ${team(m.away).short}`} refresh hero={<Night lit={m.status !== 'finished'}><View style={{ paddingTop: i.top + 8, paddingHorizontal: 20, paddingBottom: 128, gap: 16 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}><Press accessibilityLabel={t('back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' }}><Icon n="back" c="#FFF" /></Press><T v="h3" c="#FFF" style={{ flex: 1, textAlign: 'center', marginRight: 34 }}>{comp(m.competition, m.round)}</T></View>
    <MatchBoard m={m} />{m.ht && m.status === 'finished' && <T v="small" c="#C9D2E3" style={{ textAlign: 'center' }}>{t('half_time')} {m.ht[0]}–{m.ht[1]}</T>}</View></Night>}>
    <View style={{ paddingTop: 12 }}><Source s={m.source} /></View>
    <Chips>{(['before', 'during', 'after'] as const).map((k) => <Chip key={k} on={cur === k} onPress={() => setTab(k)}>{t(k)}</Chip>)}</Chips>
    {cur === 'before' && <Before m={m} det={det} info={[[t('kickoff'), `${day(m.date, { weekday: 'long', day: 'numeric', month: 'long' })}${m.time ? `, ${at(m)}` : ` · ${t('time_tbc').toLowerCase()}`}`, m.tentative ? t('tentative') : m.time ? `${m.time} ${t('local_time')}` : undefined], [t('venue'), m.sideTbc ? t('side_tbc') : m.venue ?? t('unavailable'), undefined], m.tv ? [t('broadcast'), m.tv, 'Portugal'] : [t('broadcast'), t('unavailable'), t('broadcast_none')]]} />}
    {cur === 'during' && <During m={m} det={det} />}{cur === 'after' && <After m={m} det={det} />}</Screen>;
}
function Before({ m, det, info }: { m: Match; det?: MatchDetail; info: [string, string, string | undefined][] }) {
  const d = useData(), { t } = useT(), th = useTheme(), rival = m.home === 'porto' ? m.away : m.home, h = headToHead(d.all, rival).filter((x) => x.id !== m.id), r = record(h), liga = d.matches.filter((x) => x.competition === 'liga');
  const P = d.partial?.rows, a = P?.find((x) => x.team === 'porto'), b = P?.find((x) => x.team === rival);
  const stake = m.competition === 'tacaliga' ? t('cup_stake') : a && b ? t('lead', { a: 'FC Porto', b: team(rival).short, n: a.pts - b.pts }) : undefined;
  const row = (id: string) => (d.standings?.rows ?? P)?.find((x) => x.team === id), fair = d.missing ? liga.filter((x) => +x.round <= d.through) : liga, ours = row('porto') ?? record(fair), theirs = row(rival) ?? record(fair, rival);
  return <>
    {info.map(([k, v, s]) => <Line key={k}><T soft style={{ width: 104 }}>{k}</T><View style={{ flex: 1 }}><T v="mid">{v}</T>{s && <T v="small" soft>{s}</T>}</View></Line>)}
    {stake && <Block title={t('stakes')}><T v="h3">{stake}</T></Block>}
    <Block title={t('lineups')}>{det?.lineups.length ? <Lineups det={det} /> : <T soft>{t('lineup_none')}</T>}</Block>
    <Block title={t('absences')}>{det?.absences.length ? det.absences.map((x) => <Line key={x.player}><T v="h3" style={{ flex: 1 }}>{x.player}</T><T v="small" soft>{team(x.team).short} · {x.detail}</T></Line>) : <T soft>{t('absences_none')}</T>}</Block>
    {h.length > 0 && <Block title={t('h2h')}><T soft>{t('h2h_since')}</T><View style={{ flexDirection: 'row', marginTop: 14, height: 76, gap: 3 }}>{([[r.w, th.royal, '#FFF', 'FC Porto'], [r.d, th.silver, '#061231', t('draw')], [r.l, team(rival).c1, team(rival).c1 === '#FFFFFF' || team(rival).c1.startsWith('#F') ? '#061231' : '#FFF', team(rival).short]] as const).map(([n, bg, fg, k]) => n > 0 && <View key={k} style={{ flex: n, backgroundColor: bg, borderRadius: 4, paddingHorizontal: 10, justifyContent: 'center', minWidth: 74 }}><T v="h1" c={fg} style={{ fontSize: 34, lineHeight: 34 }}>{n}</T><T v="tag" c={fg} numberOfLines={1}>{k}</T></View>)}</View>{h.slice(0, 5).map((x) => <MatchLine key={x.id} m={x} />)}</Block>}
    <Block title={t('form')}><Line><T v="h3" style={{ flex: 1 }}>FC Porto</T><FormLine l={form(d.ours)} /></Line></Block>
    {theirs.p > 2 && <Block title={t('strengths')}>{([['scored', 'gf'], ['conceded', 'ga']] as const).map(([k, f]) => <Duel key={k} k={k} a={ours[f] / ours.p} b={theirs[f] / theirs.p} an="FC Porto" bn={team(rival).short} suffix={t('per_game')} />)}{d.missing > 0 && !row(rival) && <Note>{t('same_rounds', { n: d.through })}</Note>}</Block>}</>;
}
function Duel({ k, a, b, an, bn, suffix, away }: { away?: boolean; k: Key; a: number; b: number; an?: string; bn?: string; suffix?: string }) {
  const { t } = useT(), th = useTheme(), s = a + b || 1, f = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(x < 10 ? 2 : 0));
  return <View style={{ paddingVertical: 10, gap: 6 }}><View style={{ flexDirection: 'row', alignItems: 'baseline' }}><T v="h2" style={{ width: 64 }}>{f(a)}</T><T soft style={{ flex: 1, textAlign: 'center' }}>{t(k)}{suffix ? ` ${suffix}` : ''}</T><T v="h2" style={{ width: 64, textAlign: 'right' }}>{f(b)}</T></View><View accessible accessibilityLabel={`${an ?? ''} ${f(a)}, ${bn ?? ''} ${f(b)}`} style={{ flexDirection: 'row', gap: 3, height: 8 }}><View style={{ flex: a / s || 0.010, backgroundColor: away ? th.soft : th.royalLit, borderRadius: 2 }} /><View style={{ flex: b / s || 0.010, backgroundColor: away ? th.royalLit : th.soft, borderRadius: 2 }} /></View>{an && <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T v="tag" soft>{an}</T><T v="tag" soft>{bn}</T></View>}</View>;
}
const MARK: Record<MatchEvent['type'], string> = { goal: '●', own_goal: '●', penalty: '●', missed_penalty: '○', yellow: '', red: '', sub: '⇄', var: 'VAR' };
function During({ m, det }: { m: Match; det?: MatchDetail }) {
  const { t } = useT(), th = useTheme();
  if (!det) return <>{m.scorers && <Block first title={t('scorers')}>{m.scorers.map((s) => <Line key={s}><T v="h3">{s}</T></Line>)}</Block>}<Block first={!m.scorers} title={t('timeline')}><T soft>{t('detail_none')}</T></Block></>;
  return <><Block first title={t('timeline')}>{[...det.events].reverse().map((e) => <Line key={e.id}><T v="h2" style={{ width: 46 }}>{e.minute}’</T>{e.type === 'yellow' || e.type === 'red' ? <View accessibilityLabel={e.type} style={{ width: 13, height: 18, borderRadius: 2, backgroundColor: e.type === 'red' ? th.red : th.yellow }} /> : <T v="h3" style={{ minWidth: 13 }}>{MARK[e.type]}</T>}<View style={{ flex: 1 }}><T v="h3">{e.player ?? team(e.team).short}</T><T v="small" soft>{[team(e.team).short, e.related, e.type === 'var' ? e.detail : undefined].filter(Boolean).join(' · ')}</T></View></Line>)}</Block>
    {det.events.length > 0 && <Block title={t('moments')}><Pulse m={m} det={det} /></Block>}
    {det.stats.length > 0 && <Block title={t('stats')}>{det.stats.map((s) => <Duel key={s.key} k={s.key as Key} away={m.home !== 'porto'} a={s.home ?? 0} b={s.away ?? 0} />)}</Block>}
    {det.shots.length > 0 && <Block title={t('shots')}><Svg width="100%" height={220} viewBox="0 0 100 64"><Rect width={100} height={64} fill={th.royal} rx={1} /><Path d="M50 0V64M0 14H16V50H0M100 14H84V50H100M50 32m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" stroke="#8DB2FF" strokeWidth={0.400} fill="none" />{det.shots.map((s, i) => <Circle key={i} cx={s.x} cy={s.y * 0.640} r={1 + (s.xg ?? 0.100) * 4} fill={s.goal ? '#FFF' : 'none'} stroke="#FFF" strokeWidth={0.500} />)}</Svg></Block>}
    <Note>{det.source.name}</Note></>;
}
/** Les temps forts sur 90 minutes, Porto au-dessus, adversaire en dessous. Ce n'est pas une mesure de domination. */
function Pulse({ det }: { m: Match; det: MatchDetail }) {
  const th = useTheme();
  return <Svg width="100%" height={92} viewBox="0 0 360 92"><Path d="M0 46H360M180 40V52" stroke={th.soft} strokeWidth={1} />{det.events.map((e) => { const up = e.team === 'porto', h = ['goal', 'penalty', 'own_goal'].includes(e.type) ? 38 : e.type === 'red' ? 28 : 12; return <Rect key={e.id} x={Math.min(95, e.minute) * 3.780 - 2} y={up ? 46 - h : 46} width={5} height={h} fill={up ? th.royalLit : th.soft} />; })}</Svg>;
}
function Lineups({ det }: { det: MatchDetail }) {
  const { t, colon } = useT(), [k, set] = useState(0), l = det.lineups[k]; if (!l) return null;
  return <><Chips>{det.lineups.map((x, i) => <Chip key={x.team} on={i === k} onPress={() => set(i)}>{team(x.team).short} {x.formation ?? ''}</Chip>)}</Chips>{l.start.map((p) => <Line key={p.name}><T v="h2" style={{ width: 36 }}>{p.number}</T><T v="h3" style={{ flex: 1 }}>{p.name}</T>{p.rating && <T v="h3">{p.rating.toFixed(1)}</T>}</Line>)}<T v="small" soft style={{ marginTop: 10 }}>{t('bench')}{colon}{l.bench.map((p) => p.name).join(', ')}</T></>;
}
function After({ m, det }: { m: Match; det?: MatchDetail }) {
  const { t } = useT(), d = useData(), s = useStore(), th = useTheme(), mine = s.motm[m.id], [tally, setTally] = useState<{ player: string; n: number }[]>([]), recent = m.season === d.season && m.status === 'finished' && Date.now() - kickoff(m) < 50 * 3600_000;
  useEffect(() => { if (API) void api.get<{ player: string; n: number }[]>(`/v1/votes/${encodeURIComponent(m.id)}`).then(setTally).catch(() => {}); }, [m.id]);
  const vote = (p: string) => { s.set({ motm: { ...s.motm, [m.id]: p } }); if (API && recent) void api.auth<typeof tally>(`/v1/votes/${encodeURIComponent(m.id)}`, 'PUT', { player: p }).then(setTally).catch(() => {}); };
  const was = s.attended.includes(m.id);
  if (m.status === 'scheduled') return <Block first title={t('to_come')}><T soft>{t('lineup_none')}</T></Block>;
  return <><Line onPress={() => s.set({ attended: toggle(s.attended, m.id) })}><View style={{ width: 28, height: 28, borderRadius: 4, borderWidth: 2, borderColor: was ? th.royal : th.soft, backgroundColor: was ? th.royal : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{was && <Icon n="check" s={18} c="#FFF" />}</View><T v="h3">{t('stands')}</T></Line>
    {m.scorers && <Block title={t('scorers')}>{m.scorers.map((x) => <Line key={x}><T v="h3">{x}</T></Line>)}</Block>}
    {det ? <Block title={t('stats')}>{det.stats.map((x) => <Duel key={x.key} k={x.key as Key} away={m.home !== 'porto'} a={x.home ?? 0} b={x.away ?? 0} />)}<Lineups det={det} /></Block> : <Block title={t('stats')}><T soft>{t('detail_none')}</T></Block>}
    {m.season === d.season && m.status === 'finished' && <Block title={t('motm')}><T soft>{t('motm_hint')}</T><ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, marginTop: 10 }} contentContainerStyle={{ gap: 14, paddingHorizontal: 20 }}>{d.squad.players.filter((p) => p.pos !== 'GK').concat(d.squad.players.filter((p) => p.pos === 'GK')).map((p) => { const on = mine === p.id, n = tally.find((x) => x.player === p.id)?.n; return <Press key={p.id} onPress={() => vote(p.id)} accessibilityState={{ selected: on }} style={{ width: 84, alignItems: 'center', gap: 6, paddingVertical: 10, borderRadius: 6, backgroundColor: on ? th.tint : undefined }}><Shirt n={p.number} s={62} /><T v="tag" style={{ textAlign: 'center' }} numberOfLines={2}>{p.name}</T>{n ? <T v="tag" soft>{n} {t('votes')}</T> : null}</Press>; })}</ScrollView></Block>}
    <Press onPress={() => open(m.source.url)} style={{ marginTop: 24 }}><Source s={m.source} /></Press></>;
}
