import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { useData } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { Chip, Line, Note, Shirt, Sub, T } from '@/ui/kit';

export default function Compare() {
  const { a } = useLocalSearchParams<{ a?: string }>(), { squad, now } = useData(), { t } = useT(), [ids, set] = useState<string[]>(a ? [a] : []), sel = ids.map((i) => squad.players.find((p) => p.id === i)).filter((p) => !!p);
  const sum = (p: (typeof sel)[number], k: 'apps' | 'minutes' | 'goals' | 'assists') => p.stats?.reduce((n, s) => n + s[k], 0), rows = [[t('position'), (p: (typeof sel)[number]) => t(`pos_${p.pos}`)], [t('age'), (p: (typeof sel)[number]) => p.birth && Math.floor((now - Date.parse(p.birth)) / 31_557_600_000)], ...(['apps', 'minutes', 'goals', 'assists'] as const).map((k) => [t(k), (p: (typeof sel)[number]) => sum(p, k)] as const)] as const;
  return <Sub title={t('compare')}><T soft>{t('compare_pick')}</T>{sel.length > 0 && <View style={{ marginTop: 18 }}><View style={{ flexDirection: 'row' }}><View style={{ width: 92 }} />{sel.map((p) => <View key={p.id} style={{ flex: 1, alignItems: 'center', gap: 4 }}><Shirt n={p.number} s={72} /><T v="mid" style={{ textAlign: 'center' }}>{p.name}</T></View>)}</View>{rows.map(([k, f]) => <Line key={k}><T v="small" soft style={{ width: 80 }}>{k}</T>{sel.map((p) => <T key={p.id} v="h3" style={{ flex: 1, textAlign: 'center' }}>{f(p) ?? '–'}</T>)}</Line>)}{!sel.some((p) => p.stats) && <Note>– {t('not_provided').toLowerCase()}</Note>}</View>}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 24 }}>{squad.players.map((p) => <Chip key={p.id} on={ids.includes(p.id)} onPress={() => set(ids.includes(p.id) ? ids.filter((x) => x !== p.id) : [...ids, p.id].slice(-3))}>{p.number} {p.name}</Chip>)}</View></Sub>;
}
