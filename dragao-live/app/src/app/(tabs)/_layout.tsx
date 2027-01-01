import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT, type Key } from '@/lib/i18n';
import { Icon, tap, T, type IconName } from '@/ui/kit';
import { useTheme } from '@/ui/theme';

const TABS: Record<string, [IconName, Key]> = { index: ['home', 'home'], matches: ['ball', 'matches'], news: ['news', 'news'], club: ['club', 'club'], mine: ['me', 'mine'] };
export default function Layout() {
  const t = useTheme(), i = useSafeAreaInsets(), { t: tr } = useT();
  return <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: t.bg }, animation: 'fade' }} tabBar={({ state, emitter, navigateToTab }) => (
    <View role="tablist" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: Math.max(i.bottom, 8), paddingTop: 6, backgroundColor: t.dark ? '#040C23' : '#FFF', borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.line, flexDirection: 'row', justifyContent: 'center' }}>
      {state.routes.map((r, k) => { const x = TABS[r.name]; if (!x) return null; const on = state.index === k, c = on ? (t.dark ? '#FFF' : t.royal) : t.soft;
        return <Pressable key={r.key} role="tab" aria-selected={on} accessibilityLabel={tr(x[1])} onPress={() => { const e = emitter.emit({ type: 'tabPress', target: r.key, canPreventDefault: true }); if (!on && !e.defaultPrevented) { tap(); navigateToTab(r.key); } }} style={{ flex: 1, maxWidth: 140, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 50 }}><Icon n={x[0]} s={25} c={c} /><T v="tag" c={c} numberOfLines={1} maxFontSizeMultiplier={1.200}>{tr(x[1])}</T></Pressable>; })}</View>)}>
    {Object.keys(TABS).map((n) => <Tabs.Screen key={n} name={n} />)}</Tabs>;
}
