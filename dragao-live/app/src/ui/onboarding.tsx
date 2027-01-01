import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Lang, Section } from '@shared/types';
import { useT, type Key } from '@/lib/i18n';
import { enablePush } from '@/lib/push';
import { toggle, useStore } from '@/lib/store';
import { Dragon, Icon, Press, T } from './kit';
import { Night } from './stadium';

export const SECTIONS: { id: Section; k: Key }[] = [{ id: 'women', k: 'women' }, { id: 'b', k: 'b' }, { id: 'youth', k: 'youth' }, { id: 'basket', k: 'basket' }, { id: 'handball', k: 'handball' }, { id: 'hockey', k: 'hockey' }, { id: 'other', k: 'other' }, { id: 'board', k: 'board' }, { id: 'finance', k: 'finance' }, { id: 'museum', k: 'museum' }, { id: 'foundation', k: 'foundation' }, { id: 'shop', k: 'shop' }, { id: 'tickets', k: 'tickets' }];
export const LANGS: [Lang, string][] = [['pt', 'Português'], ['fr', 'Français'], ['en', 'English']];
const Cta = ({ children, onPress, quiet }: { children: React.ReactNode; onPress: () => void; quiet?: boolean }) => <Press onPress={onPress} style={{ minHeight: 54, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: quiet ? 'transparent' : '#FFF' }}><T v="h3" c={quiet ? '#FFF' : '#0B47C2'}>{children}</T></Press>;

export function Onboarding() {
  const i = useSafeAreaInsets(), { t } = useT(), { lang, sections, set } = useStore(), [step, go] = useState(0);
  const end = () => set({ onboarded: true });
  return <View style={{ flex: 1, backgroundColor: '#061231' }}><Night fill><View style={{ flex: 1, paddingTop: i.top + 24, paddingHorizontal: 24, paddingBottom: i.bottom + 150, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
    {step === 0 && <><View style={{ flexDirection: 'row', gap: 8 }}>{LANGS.map(([id, n]) => <Press key={id} accessibilityState={{ selected: lang === id }} onPress={() => set({ lang: id })} style={{ minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 6, backgroundColor: lang === id ? '#FFF' : 'rgba(255,255,255,0.100)' }}><T v="mid" c={lang === id ? '#0B47C2' : '#FFF'}>{n}</T></Press>)}</View>
      <View style={{ flex: 1, justifyContent: 'center', gap: 18 }}><Dragon s={150} c="#FFF" e="#0B3A9E" /><T v="h1" c="#FFF" style={{ fontSize: 60, lineHeight: 56 }}>{t('on_welcome')}</T><T c="#C9D2E3">{t('on_indep')}</T></View><Cta onPress={() => go(1)}>{t('cont')}</Cta></>}
    {step === 1 && <><T v="h1" c="#FFF">{t('on_sections')}</T><T c="#C9D2E3" style={{ marginTop: 8, marginBottom: 14 }}>{t('on_sections_hint')}</T><ScrollView style={{ flex: 1, marginBottom: 14 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{SECTIONS.map((s) => { const on = sections.includes(s.id); return <Press key={s.id} role="checkbox" aria-checked={on} onPress={() => set({ sections: toggle(sections, s.id) })} style={{ minHeight: 46, paddingHorizontal: 14, borderRadius: 6, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: on ? '#FFF' : 'rgba(6,18,49,0.700)', borderWidth: 1, borderColor: on ? '#FFF' : 'rgba(201,210,227,0.350)' }}>{on && <Icon n="check" s={18} c="#0B47C2" />}<T v="mid" c={on ? '#0B47C2' : '#FFF'}>{t(s.k)}</T></Press>; })}</ScrollView><Cta onPress={() => go(2)}>{t('cont')}</Cta></>}
    {step === 2 && <><View style={{ flex: 1, justifyContent: 'center', gap: 16 }}><Icon n="bell" s={64} c="#FFF" /><T v="h1" c="#FFF" style={{ fontSize: 52, lineHeight: 50 }}>{t('on_notif')}</T>{(['goal', 'lineup', 'transfer'] as const).map((k) => <T key={k} v="h3" c="#FFF">{{ goal: { pt: 'Golo do Porto', fr: 'But de Porto', en: 'Porto goal' }, lineup: { pt: 'Onze oficial', fr: 'Composition officielle', en: 'Official line-up' }, transfer: { pt: 'Transferência oficial', fr: 'Transfert officiel', en: 'Confirmed transfer' } }[k][lang]}</T>)}</View>
      <Cta onPress={() => void enablePush().catch(() => {}).finally(end)}>{t('allow_push')}</Cta><Cta quiet onPress={end}>{t('later')}</Cta></>}
  </View></Night></View>;
}
