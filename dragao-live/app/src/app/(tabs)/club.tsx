import React from 'react';
import { View } from 'react-native';
import { useData } from '@/lib/data';
import { useT, type Key } from '@/lib/i18n';
import { useStore } from '@/lib/store';
import { Block, go, Icon, Line, Press, Scales, Screen, Shirt, T } from '@/ui/kit';
import { Today } from '@/ui/parts';
import { useTheme } from '@/ui/theme';
import { countTitles } from '@shared/history';

export default function Club() {
  const { t } = useT(), th = useTheme(), { squad } = useData(), { sections } = useStore();
  const row = (k: Key, path: string, sub?: string) => <Line key={path} onPress={() => go(path)}><View style={{ flex: 1 }}><T v="h2">{t(k)}</T>{sub && <T v="small" soft>{sub}</T>}</View><Icon n="next" s={20} c={th.soft} /></Line>;
  return <Screen title={t('club')}>
    <Press onPress={() => go('/museum')} style={{ backgroundColor: th.royal, borderRadius: 8, overflow: 'hidden', padding: 20, minHeight: 190, justifyContent: 'flex-end' }}><Scales c="#FFFFFF" o={0.200} k={1.600} /><T v="num" c="#FFF" style={{ fontSize: 128, lineHeight: 116 }}>{countTitles()}</T><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><T v="h2" c="#FFF">{t('titles')} · {t('museum').toLowerCase()}</T><Icon n="next" c="#FFF" /></View></Press>
    <Press onPress={() => go('/squad')} style={{ marginTop: 12, backgroundColor: th.surface, borderRadius: 8, padding: 20, gap: 14, overflow: 'hidden' }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T v="h2">{t('squad')}</T><Icon n="next" c={th.soft} /></View><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{[99, 5, 8, 10, 9].map((n) => squad.players.find((p) => p.number === n)).map((p) => p && <Shirt key={p.id} n={p.number} s={58} />)}</View></Press>
    <View style={{ marginTop: 14 }}>{row('mercato', '/mercato')}{row('table', '/table')}{row('shop', '/shop')}{row('sections', '/settings/sections', sections.map((s) => t(s as Key)).join(', '))}{row('sources', '/sources')}</View>
    <Block title={t('on_this_day')}><Today /></Block></Screen>;
}
