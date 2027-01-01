import React from 'react';
import { View } from 'react-native';
import { useData } from '@/lib/data';
import { points, score } from '@/lib/fan';
import { useT } from '@/lib/i18n';
import { useStore } from '@/lib/store';
import { Block, Icon, Line, Press, Sub, T, TeamMark } from '@/ui/kit';
import { useTheme } from '@/ui/theme';
import { kickoff } from '@shared/time';
import { team } from '@shared/teams';

export default function Predictions() {
  const d = useData(), { t, day, comp } = useT(), { predictions: P, set } = useStore(), th = useTheme(), up = d.ours.filter((m) => m.status === 'scheduled' && kickoff(m) > d.now).slice(0, 5), done = d.ours.filter((m) => P[m.id] && m.score && m.status === 'finished').reverse();
  const step = (id: string, k: 0 | 1, v: number) => { const p = [...(P[id] ?? [0, 0])] as [number, number]; p[k] = Math.min(15, Math.max(0, p[k] + v)); set({ predictions: { ...P, [id]: p } }); };
  return <Sub title={t('predictions')} onBlue={<View style={{ marginTop: 6 }}><T v="num" c="#FFF">{points(P, d.ours)}</T><T c="#DCE6FF">{t('predictions_note')}</T></View>}>
    {up.map((m) => <View key={m.id} style={{ paddingVertical: 18, borderBottomWidth: 1, borderColor: th.line, gap: 10 }}><T v="small" soft>{comp(m.competition, m.round)} · {day(m.date)}</T>{([m.home, m.away] as const).map((id, k) => <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><TeamMark id={id} s={32} /><T v="h3" style={{ flex: 1 }}>{team(id).short}</T>{([-1, 1] as const).map((v) => <React.Fragment key={v}>{v === 1 && <T v="h1" accessibilityLabel={`${team(id).short} ${P[m.id]?.[k] ?? '–'}`} style={{ width: 40, textAlign: 'center' }}>{P[m.id]?.[k] ?? '–'}</T>}<Press accessibilityLabel={`${team(id).short} ${v > 0 ? '+1' : '−1'}`} onPress={() => step(m.id, k as 0 | 1, v)} style={{ width: 44, height: 44, borderRadius: 6, backgroundColor: th.surface, alignItems: 'center', justifyContent: 'center' }}><Icon n={v > 0 ? 'plus' : 'minus'} s={20} /></Press></React.Fragment>)}</View>)}</View>)}
    {done.length > 0 && <Block title={t('results')}>{done.map((m) => <Line key={m.id}><View style={{ flex: 1 }}><T v="h3">{team(m.home).short} {m.score!.join('–')} {team(m.away).short}</T><T v="small" soft>{P[m.id]!.join('–')}</T></View><T v="h2">+{score(P[m.id]!, m)}</T></Line>)}</Block>}</Sub>;
}
