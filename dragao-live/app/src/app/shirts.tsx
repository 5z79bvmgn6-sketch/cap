import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useT } from '@/lib/i18n';
import { useStore, type Shirt as S } from '@/lib/store';
import { Block, Button, Chip, Chips, Press, Shirt, Sub, T } from '@/ui/kit';
import { F, useTheme } from '@/ui/theme';

const LOOK: Record<S['kind'], [string, string]> = { home: ['#0B47C2', '#FFFFFF'], away: ['#061231', '#0C1F4D'], third: ['#C9D2E3', '#F3F6FF'], retro: ['#3E78F0', '#F3F6FF'] };
export default function Shirts() {
  const { t } = useT(), { shirts, set } = useStore(), th = useTheme(), [f, setF] = useState({ season: '2026/27', label: '', number: '', kind: 'home' as S['kind'] });
  const field = (k: 'season' | 'label' | 'number', l: string, flex: number) => <View style={{ flex, minWidth: 0 }}><T v="tag" soft>{l}</T><TextInput accessibilityLabel={l} value={f[k]} onChangeText={(v) => setF({ ...f, [k]: k === 'number' ? v.replace(/\D/g, '').slice(0, 2) : v.slice(0, 20) })} keyboardType={k === 'number' ? 'number-pad' : 'default'} style={{ minHeight: 48, width: '100%', borderRadius: 6, paddingHorizontal: 12, backgroundColor: th.surface, color: th.ink, fontFamily: F.mid, fontSize: 17 }} /></View>;
  return <Sub title={t('shirts')}>{shirts.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 22 }}>{shirts.map((s) => <View key={s.id} style={{ width: '50%', alignItems: 'center', gap: 4 }}><Shirt n={s.number || undefined} s={130} a={LOOK[s.kind][0]} b={LOOK[s.kind][1]} ink={s.kind === 'away' ? '#FFF' : undefined} /><T v="h3">{s.label || t(`k_${s.kind}`)}</T><T v="small" soft>{s.season}</T><Press onPress={() => set({ shirts: shirts.filter((x) => x.id !== s.id) })} style={{ minHeight: 44, justifyContent: 'center' }}><T v="small" c={th.link}>{t('remove')}</T></Press></View>)}</View> : <T soft>{t('shirts_none')}</T>}
    <Block title={t('add')}><Chips>{(['home', 'away', 'third', 'retro'] as const).map((k) => <Chip key={k} on={f.kind === k} onPress={() => setF({ ...f, kind: k })}>{t(`k_${k}`)}</Chip>)}</Chips><View style={{ flexDirection: 'row', gap: 10, marginVertical: 12 }}>{field('season', t('season'), 3)}{field('label', t('name_back'), 4)}{field('number', t('number'), 2)}</View><Button icon="plus" onPress={() => { set({ shirts: [{ ...f, id: String(Date.now()) }, ...shirts] }); setF({ ...f, label: '', number: '' }); }}>{t('add')}</Button></Block></Sub>;
}
