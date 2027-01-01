import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useRef } from 'react';
import { Modal, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { create } from 'zustand';
import { useT } from '@/lib/i18n';
import { useStore } from '@/lib/store';
import { team } from '@shared/teams';
import type { Sound } from '@shared/notifications';
import { Dragon, T } from './kit';
import { SCALE } from './marks';

export const SOUNDS = { crowd: require('../../assets/sounds/crowd.wav'), dragon: require('../../assets/sounds/dragon.wav'), drum: require('../../assets/sounds/drum.wav'), whistle: require('../../assets/sounds/whistle.wav'), title: require('../../assets/sounds/title.wav') };
let player: AudioPlayer | undefined;
/** playsInSilentMode reste à false : un iPhone en silencieux reste silencieux. */
export function play(s: Sound) {
  player?.remove(); player = undefined;
  if (!(s in SOUNDS)) return;
  void setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
  player = createAudioPlayer(SOUNDS[s as keyof typeof SOUNDS]); player.play();
}
export interface Goal { home: string; away: string; score: [number, number]; scorer?: string; minute?: number; preview?: boolean }
export const useGoal = create<{ goal?: Goal; fire: (g: Goal) => void; clear: () => void }>((set) => ({ fire: (goal) => set({ goal }), clear: () => set({ goal: undefined }) }));

const Fall = ({ i, n, w, h, p }: { i: number; n: number; w: number; h: number; p: SharedValue<number> }) => {
  const cols = 8, size = w / 7 + 1, k_ = n - 1 - i, r = Math.floor(k_ / cols), c = k_ % cols, rows = n / cols;
  const a = useAnimatedStyle(() => { const k = Math.min(1, Math.max(0, p.value * 2.200 - (rows - r) / rows - Math.abs(c - 3) * 0.040)); return { opacity: k, transform: [{ translateY: (1 - k) * 90 }, { scale: 0.600 + 0.400 * k }] }; });
  return <Animated.View style={[{ position: 'absolute', left: c * (w / 7) - (r % 2 ? w / 14 : 0), top: h - (rows - r) * size * 0.720 }, a]}><Svg width={size} height={size * 1.150} viewBox="0 0 40 46"><Path d={SCALE} fill={(r + c) % 3 ? '#0B47C2' : '#1656DC'} stroke="#4C83F5" strokeWidth={1} /></Svg></Animated.View>;
};
function Show({ g, close }: { g: Goal; close: () => void }) {
  const { width: w, height: h } = useWindowDimensions(), still = useReducedMotion(), { t } = useT(), prefs = useStore((s) => s.celebrate);
  const p = useSharedValue(still ? 1 : 0), head = useSharedValue(still ? 1 : 0), num = useSharedValue(still ? 1 : 0), flash = useSharedValue(0);
  const n = 8 * (Math.ceil(h / (w / 7 * 0.720)) + 2), done = useRef(close); done.current = close;
  useEffect(() => {
    if (prefs.sound) play('crowd');
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (prefs.haptics && Platform.OS !== 'web') [0, 110, 220, 620, 760, 900].forEach((d) => timers.push(setTimeout(() => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), d)));
    if (!still) { p.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }); head.value = withDelay(380, withSpring(1, { damping: 11, stiffness: 120 })); num.value = withDelay(760, withSpring(1, { damping: 9, stiffness: 160 })); flash.value = withDelay(700, withSequence(withTiming(0.550, { duration: 90 }), withTiming(0, { duration: 500 }))); }
    timers.push(setTimeout(() => done.current(), 5200));
    return () => { timers.forEach(clearTimeout); player?.remove(); player = undefined; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const H = useAnimatedStyle(() => ({ opacity: Math.min(1, head.value), transform: [{ translateX: (1 - head.value) * -160 }, { scale: 0.700 + head.value * 0.300 }] }));
  const N = useAnimatedStyle(() => ({ opacity: Math.min(1, num.value), transform: [{ scale: 1.900 - num.value * 0.900 }] })), X = useAnimatedStyle(() => ({ opacity: flash.value }));
  return <Pressable accessibilityLabel={t('close')} onPress={close} style={{ flex: 1, backgroundColor: 'rgba(6,18,49,0.850)', overflow: 'hidden' }}>
    {Array.from({ length: n }, (_, i) => <Fall key={i} i={i} n={n} w={w} h={h} p={p} />)}
    <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', padding: 24 }]}><Animated.View style={H}><Dragon s={Math.min(w * 0.620, 300)} c="#FFF" e="#0B47C2" /></Animated.View>
      <Animated.View style={[{ alignItems: 'center' }, N]}><T v="num" c="#FFF" style={{ fontSize: 132, lineHeight: 122 }}>{g.score[0]}–{g.score[1]}</T><T v="h2" c="#FFF">{team(g.home).short} – {team(g.away).short}</T>
        <T v="h1" c="#FFF" style={{ marginTop: 14, textAlign: 'center' }}>{g.scorer ?? (g.preview ? t('preview') : '')}{g.minute ? ` ${g.minute}’` : ''}</T></Animated.View></View>
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#FFF' }, X]} /></Pressable>;
}
export function GoalStage() { const { goal, clear } = useGoal(); return <Modal visible={!!goal} transparent animationType="fade" statusBarTranslucent onRequestClose={clear}>{goal && <Show g={goal} close={clear} />}</Modal>; }
