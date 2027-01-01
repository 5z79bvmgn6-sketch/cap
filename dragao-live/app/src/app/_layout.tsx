import { useFonts } from 'expo-font';
import { SofiaSans_400Regular, SofiaSans_600SemiBold, SofiaSans_800ExtraBold } from '@expo-google-fonts/sofia-sans';
import { SofiaSansExtraCondensed_800ExtraBold, SofiaSansExtraCondensed_900Black } from '@expo-google-fonts/sofia-sans-extra-condensed';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { API, api, syncPrefs } from '@/lib/api';
import { DataProvider, useData } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { channels, onNotificationTap } from '@/lib/push';
import { useStore } from '@/lib/store';
import { syncActivity, updateWidget } from '@/lib/surfaces';
import { GoalStage, useGoal } from '@/ui/goal';
import { go } from '@/ui/kit';
import { Onboarding } from '@/ui/onboarding';
import { useTheme } from '@/ui/theme';
import { PORTO, team } from '@shared/teams';
import type { Match, MatchDetail } from '@shared/types';
import { isLive } from '@shared/stats';
import { kickoff } from '@shared/time';

void SplashScreen.preventAutoHideAsync().catch(() => {});

/** Observe les données et pilote ce qui vit hors des écrans : célébration, widget, activité en direct, synchronisation. */
function Conductor() {
  const { ours, next, live } = useData(), fire = useGoal((s) => s.fire), { comp, day, at, lang } = useT(), last = useRef(new Map<string, number>());
  const { sections, notif, attended, shirts, predictions, motm, quizBest, order, hidden } = useStore();
  // Le buteur vient du détail du match ; s'il tarde, on célèbre sans attendre.
  const celebrate = async (m: Match) => {
    const wait = new Promise<undefined>((r) => setTimeout(r, 2500)), det = API ? await Promise.race([api.get<MatchDetail>(`/v1/matches/${encodeURIComponent(m.id)}`).catch(() => undefined), wait]) : undefined;
    const g = det?.events.filter((e) => ['goal', 'penalty', 'own_goal'].includes(e.type) && e.team === PORTO).at(-1), fresh = g && Math.abs(g.minute - (m.minute ?? g.minute)) <= 4;
    fire({ home: m.home, away: m.away, score: m.score!, minute: fresh ? g.minute : m.minute, scorer: fresh ? g.player : undefined });
  };
  useEffect(() => {
    for (const m of ours) {
      if (!m.score) { if (isLive(m)) last.current.set(m.id, 0); continue; }
      const mine = m.home === PORTO ? m.score[0] : m.score[1], was = last.current.get(m.id);
      if (isLive(m) && was !== undefined && mine > was) void celebrate(m);
      last.current.set(m.id, mine);
    }
    const act = live ?? ours.find((m) => m.status === 'finished' && Date.now() - kickoff(m) < 4 * 3600_000);
    void syncActivity(act);
  }, [ours, live]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (next) void updateWidget({ comp: comp(next.competition, next.round), home: team(next.home).short, away: team(next.away).short, when: `${day(next.date)}${next.time ? ` · ${at(next)}` : ''}`, at: kickoff(next), timed: !!next.time }).catch(() => {}); }, [next, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void channels().catch(() => {}); if (!API) return; const t = setTimeout(() => void syncPrefs().catch(() => {}), 1500); return () => clearTimeout(t); }, [lang, sections, notif, attended, shirts, predictions, motm, quizBest, order, hidden]);
  useEffect(() => onNotificationTap(go), []);
  return null;
}
function Shell() {
  const t = useTheme(), { ready, onboarded } = useStore();
  const [fonts, err] = useFonts({ SofiaSans_400Regular, SofiaSans_600SemiBold, SofiaSans_800ExtraBold, SofiaSansExtraCondensed_800ExtraBold, SofiaSansExtraCondensed_900Black });
  const ok = ready && (fonts || !!err);
  useEffect(() => { if (ok) void SplashScreen.hideAsync().catch(() => {}); }, [ok]);
  if (!ok) return null;
  if (!onboarded) return <><StatusBar style="light" /><Onboarding /></>;
  return <DataProvider><StatusBar style={t.dark ? 'light' : 'auto'} /><Conductor /><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg }, animation: 'slide_from_right' }}><Stack.Screen name="(tabs)" /></Stack><GoalStage /></DataProvider>;
}
export default function Root() { return <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaProvider><Shell /></SafeAreaProvider></GestureHandlerRootView>; }
