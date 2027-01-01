import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, Stack } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, G, Path, Pattern, Rect } from 'react-native-svg';
import { useData } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { useStore } from '@/lib/store';
import type { Match, SourceRef } from '@shared/types';
import { outcome } from '@shared/stats';
import { team } from '@shared/teams';
import { DRAGON, SCALE } from './marks';
import { F, GUTTER, useTheme } from './theme';

export const tap = (s: 'light' | 'medium' | 'heavy' = 'light') => { if (Platform.OS !== 'web' && useStore.getState().celebrate.haptics) void Haptics.impactAsync({ light: Haptics.ImpactFeedbackStyle.Light, medium: Haptics.ImpactFeedbackStyle.Medium, heavy: Haptics.ImpactFeedbackStyle.Heavy }[s]); };

const V = {
  num: { fontFamily: F.num, fontSize: 64, lineHeight: 62, letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  h1: { fontFamily: F.head, fontSize: 42, lineHeight: 42, letterSpacing: -0.2 }, h2: { fontFamily: F.head, fontSize: 27, lineHeight: 29 },
  h3: { fontFamily: F.bold, fontSize: 17, lineHeight: 22 }, body: { fontFamily: F.body, fontSize: 16, lineHeight: 23 }, mid: { fontFamily: F.mid, fontSize: 16, lineHeight: 21 }, small: { fontFamily: F.body, fontSize: 14, lineHeight: 19 }, tag: { fontFamily: F.mid, fontSize: 13, lineHeight: 17 },
} satisfies Record<string, TextStyle>;
export function T({ v = 'body', c, soft, style, ...p }: TextProps & { v?: keyof typeof V; c?: string; soft?: boolean }) {
  const t = useTheme();
  return <Text maxFontSizeMultiplier={v === 'num' || v === 'h1' ? 1.2 : 1.6} {...p} style={[V[v] as TextStyle, { color: c ?? (soft ? t.soft : t.ink) }, style]} />;
}

const APress = Animated.createAnimatedComponent(Pressable);
export function Press({ style, onPress, children, ...p }: Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  const s = useSharedValue(1), still = useReducedMotion();
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const to = (x: number) => { if (!still) s.value = withSpring(x, { damping: 18, stiffness: 380 }); };
  return <APress accessibilityRole="button" {...p} onPressIn={() => to(0.975)} onPressOut={() => to(1)} onPress={(e) => { tap(); onPress?.(e); }} style={[a, style]}>{children}</APress>;
}
export const go = (path: string) => router.push(path as never);

export type IconName = 'home' | 'ball' | 'news' | 'club' | 'me' | 'next' | 'back' | 'bell' | 'up' | 'down' | 'eye' | 'hide' | 'check' | 'play' | 'out' | 'chat' | 'shirt' | 'share' | 'close' | 'plus' | 'minus' | 'gear';
const I: Record<Exclude<IconName, 'me'>, string> = {
  home: 'M3 20V11C6 6.5 9 5 12 5C15 5 18 6.5 21 11V20M3 20H21M7.5 20V13M12 20V12M16.5 20V13', ball: 'M4 6H20V20H4ZM4 10.5H20M8.5 3.5V7M15.5 3.5V7M9 15.2L11.2 17.2L15.2 13.2', news: 'M4 5H17V19H6C4.9 19 4 18.1 4 17ZM17 9H20V17C20 18.1 19.1 19 18 19M7.5 9H13.5M7.5 12.5H13.5M7.5 16H11',
  club: 'M5 4H19V12C19 16.5 15.5 19 12 21C8.5 19 5 16.5 5 12ZM12 4V20.5M5 11H19', next: 'M9 5L16 12L9 19', back: 'M15 5L8 12L15 19', bell: 'M6 16V11C6 7.7 8.7 5 12 5C15.3 5 18 7.7 18 11V16L19.5 18H4.5ZM10 20.5H14', up: 'M6 14L12 8L18 14', down: 'M6 10L12 16L18 10', eye: 'M2.5 12C5 7.5 8.5 6 12 6C15.5 6 19 7.5 21.5 12C19 16.5 15.5 18 12 18C8.5 18 5 16.5 2.5 12ZM12 9.5A2.5 2.5 0 1 1 12 14.5A2.5 2.5 0 1 1 12 9.5', hide: 'M4 4L20 20M9 6.5C10 6.1 11 6 12 6C15.5 6 19 7.5 21.5 12C20.8 13.2 20 14.2 19.1 15M6 8C4.600 9 3.500 10.300 2.500 12C5 16.500 8.500 18 12 18C13.400 18 14.700 17.800 16 17.200',
  check: 'M5 12.500L10 17.500L19.500 7', play: 'M8 5L18.500 12L8 19Z', out: 'M14 4H20V10M20 4L11 13M17 14V20H4V7H10', chat: 'M4 5H20V16H11L6.500 20V16H4Z', shirt: 'M8.500 4L3 7.500L5 12L7.500 11V20H16.500V11L19 12L21 7.500L15.500 4C14.500 6 9.500 6 8.500 4Z', share: 'M12 15V4M7.500 8L12 3.500L16.500 8M5 12V20H19V12', close: 'M5.500 5.500L18.500 18.500M18.500 5.500L5.500 18.500', plus: 'M12 5V19M5 12H19', minus: 'M5 12H19', gear: 'M4 7H13M17 7H20M4 17H7M11 17H20M15 4.500V9.500M9 14.500V19.500',
};
export function Icon({ n, s = 24, c }: { n: IconName; s?: number; c?: string }) {
  const t = useTheme(), col = c ?? t.ink;
  if (n === 'me') return <Dragon s={s} c={col} e="transparent" />;
  return <Svg width={s} height={s} viewBox="0 0 24 24"><Path d={I[n]} stroke={col} strokeWidth={1.8} fill="none" strokeLinecap="square" strokeLinejoin="round" /></Svg>;
}
export const Dragon = ({ s, c, e }: { s: number; c: string; e: string }) => (
  <Svg width={s} height={s} viewBox="0 0 120 120"><Path d={DRAGON.body} fill={c} />{e !== 'transparent' && [DRAGON.eye, DRAGON.nostril, ...DRAGON.plates].map((p) => <Path key={p} d={p} fill={e} />)}</Svg>
);

/** Trame d'écailles, posée en fond à très faible opacité. */
export function Scales({ c, o = 0.5, k = 1 }: { c: string; o?: number; k?: number }) {
  const id = React.useId().replace(/\W/g, '');
  const w = 40 * k, h = 52 * k;
  return <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none"><Defs><Pattern id={id} width={w} height={h} patternUnits="userSpaceOnUse"><G scale={k} stroke={c} strokeWidth={1} fill="none" opacity={o}>
    <Path d="M0 0C0 14 10 21 20 26C30 21 40 14 40 0" /><Path d="M-20 26C-20 40 -10 47 0 52C10 47 20 40 20 26" /><Path d="M20 26C20 40 30 47 40 52C50 47 60 40 60 26" /></G></Pattern></Defs><Rect width="100%" height="100%" fill={`url(#${id})`} /></Svg>;
}

/** Marque d'équipe : disque bicolore et code. Aucun écusson n'est reproduit. */
export function TeamMark({ id, s = 44 }: { id: string; s?: number }) {
  const x = team(id), cid = React.useId().replace(/\W/g, '');
  return <View accessibilityLabel={x.name}><Svg width={s} height={s} viewBox="0 0 44 44"><Defs><Pattern id={cid} width={14.667} height={44} patternUnits="userSpaceOnUse"><Rect width={14.667} height={44} fill={x.c2} /><Rect width={7.333} height={44} fill={x.c1} /></Pattern></Defs>
    <Circle cx={22} cy={22} r={21} fill={id === 'porto' ? `url(#${cid})` : x.c1} />{id !== 'porto' && <Path d="M1 22A21 21 0 0 0 43 22Z" fill={x.c2} />}<Circle cx={22} cy={22} r={21} fill="none" stroke="rgba(201,210,227,0.55)" strokeWidth={1.5} /></Svg></View>;
}
/** Maillot dessiné, numéro au dos. */
export function Shirt({ n, s = 64, a = '#0B47C2', b = '#FFFFFF', ink = '#061231' }: { n?: string | number; s?: number; a?: string; b?: string; ink?: string }) {
  const id = React.useId().replace(/\W/g, '');
  const D_ = 'M24 6L6 16L2 36L15 40L17 32V76H63V32L65 40L78 36L74 16L56 6C52 12 28 12 24 6Z';
  return <View style={{ width: s, height: s }}><Svg width={s} height={s} viewBox="0 0 80 80"><Defs><Pattern id={id} width={23} height={80} x={5.500} patternUnits="userSpaceOnUse"><Rect width={23} height={80} fill={b} /><Rect width={11.500} height={80} fill={a} /></Pattern></Defs>
    <Path d={D_} fill={`url(#${id})`} /><Path d="M24 6C28 12 52 12 56 6L52 5C48 9 32 9 28 5Z" fill={a} /><Path d={D_} fill="none" stroke="rgba(6,18,49,0.25)" strokeWidth={1} /><Rect x={22} y={26} width={36} height={32} rx={3} fill={b} /></Svg>
    {n != null && <Text allowFontScaling={false} style={{ position: 'absolute', left: 0, right: 0, top: s * 0.315, textAlign: 'center', fontFamily: F.num, fontSize: s * 0.42, lineHeight: s * 0.42, color: ink }}>{n}</Text>}</View>;
}

/** Une écaille par match : pleine = victoire, à moitié = nul, creuse = défaite, pointillée = résultat non reçu. */
export function ScaleResult({ m, w = 40 }: { m: Match; w?: number }) {
  const t = useTheme(), o = outcome(m), edge = t.dark ? '#5C8BF5' : '#0B47C2', id = React.useId().replace(/\W/g, '');
  return <Svg width={w} height={w * 1.15} viewBox="-1 -1 42 48"><Defs><Pattern id={id} width={42} height={48} patternUnits="userSpaceOnUse"><Rect width={42} height={22} fill={t.silver} /></Pattern></Defs>
    <Path d={SCALE} fill={o === 'W' ? t.royal : o === 'L' ? t.sunk : m.status === 'scheduled' ? t.surface : t.bg} stroke={m.status === 'scheduled' ? t.line : edge} strokeWidth={1.400} strokeDasharray={m.status === 'unknown' ? '3 3' : undefined} />
    {o === 'D' && <Path d={SCALE} fill={`url(#${id})`} stroke={edge} strokeWidth={1.400} />}{o === 'W' && <Path d="M4 4H36V18C36 20 35.700 22 35 24C30 14 20 9 4 9Z" fill="#2E6BF0" />}{o === 'L' && <Path d="M13 13L27 27M27 13L13 27" stroke={t.soft} strokeWidth={2.500} />}</Svg>;
}
export const FormLine = ({ l, w = 26 }: { l: Match[]; w?: number }) => <View style={{ flexDirection: 'row', gap: 4 }}>{[...l].reverse().map((m) => <ScaleResult key={m.id} m={m} w={w} />)}</View>;

export function Screen({ title, children, hero, right, refresh = false, pad = true }: { title?: string; children: React.ReactNode; hero?: React.ReactNode; right?: React.ReactNode; refresh?: boolean; pad?: boolean }) {
  const t = useTheme(), i = useSafeAreaInsets(), d = useData();
  return <View style={{ flex: 1, backgroundColor: t.bg }}><Stack.Screen options={{ title: title ?? 'Dragão Live' }} />
    <ScrollView contentInsetAdjustmentBehavior="never" keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: i.bottom + 110, width: '100%', maxWidth: 720, alignSelf: 'center' }}
      refreshControl={refresh ? <RefreshControl refreshing={d.refreshing} onRefresh={() => { tap('medium'); void d.refresh(); }} tintColor={t.silver} colors={[t.royal]} /> : undefined}>
      {hero}{title && !hero && <View style={{ paddingTop: i.top + 18, paddingHorizontal: GUTTER, paddingBottom: 10, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}><T v="h1" accessibilityRole="header" style={{ flex: 1 }}>{title}</T>{right}</View>}
      <View style={pad ? { paddingHorizontal: GUTTER } : undefined}>{children}</View></ScrollView></View>;
}
/** Écran empilé : même structure, avec retour. */
export function Sub({ title, children, right, onBlue }: { title: string; children: React.ReactNode; right?: React.ReactNode; onBlue?: React.ReactNode }) {
  const t = useTheme(), i = useSafeAreaInsets(), { t: tr } = useT();
  return <Screen hero={<View style={{ backgroundColor: onBlue ? t.royal : t.bg, overflow: 'hidden' }}>{onBlue && <Scales c="#FFFFFF" o={0.13} k={1.400} />}
    <View style={{ paddingTop: i.top + 8, paddingHorizontal: GUTTER - 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Press accessibilityLabel={tr('back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/' as never))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon n="back" c={onBlue ? '#FFF' : undefined} /></Press>{right}</View>
    <View style={{ paddingHorizontal: GUTTER, paddingBottom: onBlue ? 24 : 12 }}><T v="h1" accessibilityRole="header" c={onBlue ? '#FFF' : undefined}>{title}</T>{onBlue}</View></View>}>{children}</Screen>;
}
export function Block({ title, more, onMore, children, first }: { title: string; more?: string; onMore?: () => void; children: React.ReactNode; first?: boolean }) {
  return <View style={{ marginTop: first ? 20 : 38 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 }}><T v="h2" accessibilityRole="header" style={{ flex: 1 }}>{title}</T>
    {onMore && <Press onPress={onMore} style={{ minHeight: 44, justifyContent: 'center', paddingLeft: 16 }}><LinkText>{more}</LinkText></Press>}</View>{children}</View>;
}
export const LinkText = ({ children }: { children?: React.ReactNode }) => { const t = useTheme(); return <T v="mid" c={t.link}>{children}</T>; };
export function Line({ children, onPress, style }: { children: React.ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  const t = useTheme(), s: StyleProp<ViewStyle> = [{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: t.line }, style];
  return onPress ? <Press onPress={onPress} style={s}>{children}</Press> : <View style={s}>{children}</View>;
}
export function Chip({ on, children, onPress }: { on?: boolean; children: React.ReactNode; onPress: () => void }) {
  const t = useTheme();
  return <Press onPress={onPress} accessibilityState={{ selected: !!on }} style={{ minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 6, backgroundColor: on ? t.royal : t.surface }}><T v="mid" c={on ? '#FFF' : t.ink}>{children}</T></Press>;
}
export const Chips = ({ children }: { children: React.ReactNode }) => <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -GUTTER, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: GUTTER, paddingVertical: 8 }}>{children}</ScrollView>;
export function Button({ children, onPress, quiet, icon, busy }: { children: React.ReactNode; onPress: () => void; quiet?: boolean; icon?: IconName; busy?: boolean }) {
  const t = useTheme(), c = quiet ? t.ink : '#FFF';
  return <Press onPress={onPress} disabled={busy} style={{ minHeight: 52, borderRadius: 6, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, backgroundColor: quiet ? t.surface : t.royal }}>{busy ? <ActivityIndicator color={c} /> : icon && <Icon n={icon} s={20} c={c} />}<T v="h3" c={c}>{children}</T></Press>;
}
export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  const t = useTheme(), x = useAnimatedStyle(() => ({ transform: [{ translateX: withSpring(on ? 20 : 0, { damping: 20, stiffness: 300 }) }] }));
  return <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: on }} aria-checked={on} hitSlop={8} onPress={() => { tap(); onChange(!on); }} style={{ width: 52, height: 32, borderRadius: 16, padding: 3, backgroundColor: on ? t.royal : t.sunk, borderWidth: 1, borderColor: on ? t.royalLit : t.line }}><Animated.View style={[{ width: 24, height: 24, borderRadius: 12, backgroundColor: on ? '#FFF' : t.soft }, x]} /></Pressable>;
}
export const Note = ({ children }: { children: React.ReactNode }) => <T v="small" soft style={{ marginTop: 8 }}>{children}</T>;
export const open = (url?: string) => { if (url && /^https:\/\//.test(url)) void Linking.openURL(url); };
export function Source({ s, at }: { s: SourceRef; at?: string }) {
  const { t, when, colon } = useT(), th = useTheme();
  return <Pressable accessibilityRole="link" disabled={!s.url} onPress={() => open(s.url)} style={{ minHeight: 32, justifyContent: 'center', alignSelf: 'flex-start' }}><T v="tag" soft>{t('source')}{colon}<T v="tag" c={s.url ? th.link : th.soft}>{s.name}</T>{at ? ` · ${when(at)}` : ''}</T></Pressable>;
}
/** Toujours visible : d'où viennent les données et de quand elles datent. */
export function Fresh({ c }: { c?: string }) {
  const { fresh, offline } = useData(), { t, when } = useT();
  return <T v="tag" c={c} soft accessibilityLiveRegion="polite">{offline ? `${t('offline')} ` : ''}{t(fresh.origin === 'snapshot' || fresh.origin === 'cache' || offline ? 'snapshot' : 'updated')} {when(fresh.collectedAt)}</T>;
}
export const Fade = ({ colors, style }: { colors: [string, string, ...string[]]; style?: StyleProp<ViewStyle> }) => <LinearGradient colors={colors} style={[StyleSheet.absoluteFill, style]} pointerEvents="none" />;
