import React, { useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ANSWERS } from '@/lib/answers';
import { API, api } from '@/lib/api';
import { useData } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { Dragon, Icon, Press, Source, T } from '@/ui/kit';
import { F, useTheme } from '@/ui/theme';

interface Msg { me?: boolean; text: string; sources?: { name: string; url?: string }[]; failed?: boolean }
export default function Assistant() {
  const u = useT(), { t, l, lang } = u, d = useData(), th = useTheme(), i = useSafeAreaInsets(), [log, setLog] = useState<Msg[]>([]), [q, setQ] = useState(''), [busy, setB] = useState(false), sc = useRef<React.ComponentRef<typeof ScrollView>>(null), free = !!API && d.capabilities.assistant;
  const uniq = (s: NonNullable<Msg['sources']>) => [...new Map(s.map((x) => [x.name, x])).values()];
  const ask = async (text: string) => {
    const next = [...log, { me: true, text }]; setLog(next); setQ(''); setB(true);
    try { const turns = next.filter((m) => !m.failed).slice(-9); while (turns[0] && !turns[0].me) turns.shift(); const r = await api.auth<{ text: string; sources: Msg['sources'] }>('/v1/assistant', 'POST', { lang, messages: turns.map((m) => ({ role: m.me ? 'user' : 'assistant', content: m.text.slice(0, 2000) })) }, 70_000); setLog([...next, r]); }
    catch { setLog([...next, { text: t('assistant_fail'), failed: true }]); } finally { setB(false); }
  };
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: th.bg }}><View style={{ paddingTop: i.top + 8, paddingHorizontal: 10, paddingBottom: 12, backgroundColor: th.royal, flexDirection: 'row', alignItems: 'center', gap: 6 }}><Press accessibilityLabel={t('back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon n="back" c="#FFF" /></Press><Dragon s={34} c="#FFF" e={th.royal} /><T v="h2" c="#FFF" accessibilityRole="header">{t('assistant')}</T></View>
    <ScrollView ref={sc} onContentSizeChange={() => log.length && sc.current?.scrollToEnd({ animated: true })} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center' }}><T soft>{t(free ? 'assistant_intro' : 'assistant_local')}</T>
      {log.map((m, k) => m.me ? <View key={k} style={{ alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: th.royal, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10 }}><T c="#FFF">{m.text}</T></View> : <View key={k} style={{ gap: 4 }}><T selectable style={{ fontSize: 17, lineHeight: 26 }}>{m.text}</T>{m.sources && <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14 }}>{uniq(m.sources).slice(0, 4).map((s) => <Source key={s.name} s={s} />)}</View>}</View>)}
      {busy && <View style={{ flexDirection: 'row', gap: 10 }}><ActivityIndicator color={th.link} /><T soft>{t('thinking')}</T></View>}
      <View style={{ gap: 8, marginTop: 8 }}>{ANSWERS.map((a) => <Press key={a.q.en} onPress={() => setLog([...log, { me: true, text: l(a.q) }, a.a(d, u)])} style={{ minHeight: 48, borderRadius: 6, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: th.surface }}><T v="mid">{l(a.q)}</T></Press>)}</View></ScrollView>
    {free && <View style={{ flexDirection: 'row', gap: 8, padding: 12, paddingBottom: i.bottom + 12, borderTopWidth: 1, borderColor: th.line }}><TextInput accessibilityLabel={t('ask')} placeholder={t('ask')} placeholderTextColor={th.soft} value={q} onChangeText={setQ} maxLength={500} multiline style={{ flex: 1, minHeight: 48, maxHeight: 120, borderRadius: 6, paddingHorizontal: 14, paddingTop: 13, backgroundColor: th.surface, color: th.ink, fontFamily: F.body, fontSize: 17 }} /><Press accessibilityLabel={t('send')} disabled={busy || !q.trim()} onPress={() => void ask(q.trim())} style={{ width: 48, height: 48, borderRadius: 6, backgroundColor: th.royal, alignItems: 'center', justifyContent: 'center', opacity: q.trim() ? 1 : 0.500 }}><Icon n="up" c="#FFF" /></Press></View>}</KeyboardAvoidingView>;
}
