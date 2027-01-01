import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useData } from '@/lib/data';
import { useT } from '@/lib/i18n';
import type { Match } from '@shared/types';
import { kickoff } from '@shared/time';
import { team } from '@shared/teams';
import { isLive } from '@shared/stats';
import { Dragon, Fresh, go, Icon, Press, T, TeamMark } from './kit';
import { Night } from './stadium';
import { GUTTER } from './theme';

const W = '#FFFFFF', S = '#C9D2E3';
export function Countdown({ m }: { m: Match }) {
  const { t, lang } = useT(), [now, set] = useState(Date.now);
  useEffect(() => { const i = setInterval(() => set(Date.now()), 1000); return () => clearInterval(i); }, []);
  const s = Math.max(0, Math.floor((kickoff(m) - now) / 1000)), d = Math.floor(s / 86400);
  // Sans heure officielle, on compte en jours : pas de fausse précision.
  const parts: [number, string][] = !m.time ? [[Math.ceil(s / 86400), t('d')]] : [...(d ? [[d, t('d')] as [number, string]] : []), [Math.floor(s / 3600) % 24, t('h')], [Math.floor(s / 60) % 60, t('m')], ...(d ? [] : [[s % 60, t('s')] as [number, string]])];
  return <View accessible accessibilityRole="timer" accessibilityLabel={parts.map(([n, u]) => `${n} ${u}`).join(' ')} style={{ flexDirection: 'row', gap: 18, justifyContent: 'center' }} key={lang}>
    {parts.map(([n, u], i) => <View key={u} style={{ alignItems: 'center', minWidth: 62 }}><T v="num" c={W} style={{ fontSize: 76, lineHeight: 74 }}>{i ? String(n).padStart(2, '0') : n}</T><T v="small" c={S}>{u}</T></View>)}</View>;
}
const Side = ({ id }: { id: string }) => <View style={{ flex: 1, alignItems: 'center', gap: 8 }}><TeamMark id={id} s={60} /><T v="h2" c={W} numberOfLines={1} adjustsFontSizeToFit>{team(id).short}</T></View>;

export function MatchBoard({ m }: { m: Match }) {
  const { t, day, at } = useT(), live = isLive(m), played = m.score && m.status !== 'scheduled';
  return <View style={{ gap: 20 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}><Side id={m.home} />
      <View style={{ alignItems: 'center', minWidth: 104 }}>{played ? <T v="num" c={W} style={{ fontSize: 84, lineHeight: 80 }} accessibilityLabel={`${m.score![0]} – ${m.score![1]}`}>{m.score![0]}–{m.score![1]}</T> : <><T v="h1" c={W}>{at(m) ?? '–'}</T><T v="small" c={S}>{day(m.date)}</T></>}
        {live && <T v="h3" c={W}>{m.status === 'halftime' ? t('half_time') : `${m.minute ?? ''}’`}</T>}</View><Side id={m.away} /></View>
    {m.status === 'scheduled' && <Countdown m={m} />}{m.status === 'unknown' && <T v="h3" c={S} style={{ textAlign: 'center' }}>{t('unknown')}</T>}</View>;
}
export function HomeHero() {
  const i = useSafeAreaInsets(), d = useData(), { t, comp } = useT(), m = d.live ?? d.next ?? d.last;
  return <Night lit={d.mode !== 'normal'}><View style={{ paddingTop: i.top + 10, paddingHorizontal: GUTTER, paddingBottom: 142 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 }}><Dragon s={34} c={W} e="transparent" /><T v="h2" c={W} accessibilityRole="header" style={{ flex: 1 }}>Dragão Live</T>
      <Press accessibilityLabel={t('assistant')} onPress={() => go('/assistant')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon n="chat" c={W} /></Press><Press accessibilityLabel={t('notifications')} onPress={() => go('/settings/notifications')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -10 }}><Icon n="bell" c={W} /></Press></View>
    {m && <Press onPress={() => go(`/match/${m.id}`)} accessibilityLabel={`${team(m.home).name} – ${team(m.away).name}`} style={{ paddingTop: 26, gap: 18 }}>
      <View style={{ alignItems: 'center' }}><T v="h3" c={W}>{d.mode === 'live' ? t('live') : d.mode === 'matchday' ? t('matchday') : comp(m.competition, m.round)}</T>{(m.venue || m.sideTbc) && <T v="small" c={S}>{m.sideTbc ? t('side_tbc') : m.venue}{m.tentative ? ` · ${t('tentative').toLowerCase()}` : ''}</T>}</View><MatchBoard m={m} /></Press>}
  </View><View style={{ position: 'absolute', bottom: 8, left: GUTTER, right: GUTTER, alignItems: 'center' }}><Fresh c="#DCE6FF" /></View></Night>;
}
