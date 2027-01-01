import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { useData } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { Block, Button, go, Line, Note, Shirt, Source, Sub, T } from '@/ui/kit';
import { MatchLine } from '@/ui/parts';

export default function PlayerPage() {
  const { id } = useLocalSearchParams<{ id: string }>(), d = useData(), { t, colon } = useT(), p = d.squad.players.find((x) => x.id === id);
  if (!p) return <Sub title={t('not_found')}>{null}</Sub>;
  const same = (s: string) => s === p.name || (s === p.name.split(' ').at(-1) && d.squad.players.filter((x) => x.name.split(' ').at(-1) === s).length === 1), known_ = d.ours.filter((m) => m.scorers), past = d.ours.filter((m) => m.status === 'finished').length;
  const age = p.birth && Math.floor((d.now - Date.parse(p.birth)) / 31_557_600_000), scored = known_.filter((m) => m.scorers!.some(same));
  const rows = [[t('position'), t(`pos_${p.pos}`)], [t('age'), age && String(age)], [t('nationality'), p.nationality], [t('joined'), p.joined], [t('contract'), p.contract], [t('value'), p.value && `${p.value.amount} (${p.value.source})`]] as const, known = rows.filter((r) => r[1]), missing = rows.filter((r) => !r[1]).map((r) => r[0].toLowerCase());
  return <Sub title={p.name} onBlue={<View style={{ alignItems: 'center', marginTop: 8 }}><Shirt n={p.number} s={210} a={p.pos === 'GK' ? '#C9D2E3' : '#2E6BF0'} /></View>}>
    {known.map(([k, v]) => <Line key={k}><T soft style={{ flex: 1 }}>{k}</T><T v="h3">{v}</T></Line>)}{missing.length > 0 && <Note>{t('not_provided')}{colon}{missing.join(', ')}.</Note>}
    {p.stats?.map((s) => <Block key={`${s.season}${s.competition}`} title={`${t('stats')} ${s.season}`}>{([['apps', s.apps], ['minutes', s.minutes], ['goals', s.goals], ['assists', s.assists]] as const).map(([k, v]) => <Line key={k}><T soft style={{ flex: 1 }}>{t(k)}</T><T v="h2">{v}</T></Line>)}</Block>)}
    {scored.length > 0 && <Block title={t('player_scored')}>{scored.reverse().map((m) => <MatchLine key={m.id} m={m} />)}{known_.length < past && <Note>{t('scorers_known', { n: known_.length, m: past })}</Note>}</Block>}
    <View style={{ marginTop: 28, gap: 8 }}><Button quiet onPress={() => go(`/compare?a=${p.id}`)}>{t('compare')}</Button><Source s={d.squad.source} at={d.squad.asOf} /></View></Sub>;
}
