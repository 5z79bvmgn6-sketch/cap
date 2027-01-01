import React from 'react';
import { View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { useT, type Key } from '@/lib/i18n';
import { toggle, useStore, type Block } from '@/lib/store';
import { Icon, Line, Press, Sub, T } from '@/ui/kit';
import { useTheme } from '@/ui/theme';

const K: Record<Block, Key> = { last: 'last_result', season: 'season_skin', table: 'table', news: 'news', mercato: 'mercato', absences: 'absences', today: 'on_this_day' };
export default function HomeLayout() {
  const { t } = useT(), { order, hidden, set } = useStore(), th = useTheme();
  const move = (i: number, d: number) => { const o = [...order], j = i + d; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j]!, o[i]!]; set({ order: o }); };
  const b = (n: 'up' | 'down' | 'eye' | 'hide', l: string, f: () => void, off = false) => <Press accessibilityLabel={l} disabled={off} onPress={f} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.250 : 1 }}><Icon n={n} s={22} c={th.soft} /></Press>;
  return <Sub title={t('home_layout')}><T soft>{t('home_hint')}</T><View style={{ marginTop: 10 }}>{order.map((x, i) => <Animated.View key={x} layout={LinearTransition.springify().damping(20)}><Line><T v="h3" style={{ flex: 1, opacity: hidden.includes(x) ? 0.450 : 1 }}>{t(K[x])}</T>{b('up', `${t(K[x])} ↑`, () => move(i, -1), !i)}{b('down', `${t(K[x])} ↓`, () => move(i, 1), i === order.length - 1)}{b(hidden.includes(x) ? 'hide' : 'eye', t(K[x]), () => set({ hidden: toggle(hidden, x) }))}</Line></Animated.View>)}</View></Sub>;
}
