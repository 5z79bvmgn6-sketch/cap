import * as Haptics from 'expo-haptics';
import React, { useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import { useT } from '@/lib/i18n';
import { useStore } from '@/lib/store';
import { Button, Icon, Press, Sub, T } from '@/ui/kit';
import { useTheme } from '@/ui/theme';
import { QUIZ, TIMELINE } from '@shared/history';

export default function Quiz() {
  const { t, l, colon } = useT(), th = useTheme(), { quizBest, set } = useStore(), [run, setRun] = useState(0), qs = useMemo(() => [...QUIZ].map((q) => ({ q, k: Math.random() })).sort((a, b) => a.k - b.k).map((x) => x.q), [run]), [i, setI] = useState(0), [pick, setPick] = useState<number>(), [n, setN] = useState(0), q = qs[i];
  if (!q) return <Sub title={t('quiz')}><T v="num" style={{ fontSize: 150, lineHeight: 140, marginTop: 20 }}>{n}/{qs.length}</T><T soft style={{ marginBottom: 24 }}>{t('best')}{colon}{Math.max(quizBest, n)}</T><Button onPress={() => { setRun(run + 1); setI(0); setN(0); setPick(undefined); }}>{t('again')}</Button></Sub>;
  const fact = TIMELINE.find((x) => x.id === q.ref)!;
  const choose = (k: number) => { if (pick !== undefined) return; setPick(k); if (k === q.ok) setN(n + 1); if (Platform.OS !== 'web') void Haptics.notificationAsync(k === q.ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error); };
  return <Sub title={t('quiz')} right={<T v="h3" style={{ paddingRight: 10 }}>{i + 1}/{qs.length}</T>}><View style={{ flexDirection: 'row', gap: 3, marginBottom: 24 }}>{qs.map((_, k) => <View key={k} style={{ flex: 1, height: 5, borderRadius: 2, backgroundColor: k < i || (k === i && pick !== undefined) ? th.royalLit : th.surface }} />)}</View><T v="h2" style={{ fontSize: 32, lineHeight: 35, marginBottom: 20 }}>{l(q.q)}</T>
    <View style={{ gap: 10 }}>{q.a.map((a, k) => { const good = pick !== undefined && k === q.ok, bad = pick === k && k !== q.ok; return <Press key={a} onPress={() => choose(k)} style={{ minHeight: 58, borderRadius: 6, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', backgroundColor: good ? th.royal : th.surface, opacity: pick !== undefined && !good && !bad ? 0.550 : 1, borderWidth: 2, borderColor: bad ? th.red : 'transparent' }}><T v="h3" c={good ? '#FFF' : undefined} style={{ flex: 1 }}>{a}</T>{good && <Icon n="check" c="#FFF" />}{bad && <Icon n="close" c={th.red} />}</Press>; })}</View>
    {pick !== undefined && <View style={{ marginTop: 22, gap: 16 }}><T>{l(fact.text)}</T><Button onPress={() => { if (i === qs.length - 1) set({ quizBest: Math.max(quizBest, n) }); setI(i + 1); setPick(undefined); }}>{t('cont')}</Button></View>}</Sub>;
}
