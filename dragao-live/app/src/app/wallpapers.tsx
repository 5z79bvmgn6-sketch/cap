import * as Sharing from 'expo-sharing';
import React, { useRef, useState } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useData } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { Block, Button, Dragon, Note, Scales, Sub, T } from '@/ui/kit';
import { Night } from '@/ui/stadium';
import { record } from '@shared/stats';

/** Capture une vue et ouvre la feuille de partage : enregistrer, envoyer, publier. */
function Shareable({ children, w, h }: { children: React.ReactNode; w: number; h: number }) {
  const r = useRef<React.ComponentRef<typeof View>>(null), { t } = useT(), [msg, set] = useState(false);
  const go = async () => { if (Platform.OS === 'web') { set(true); return; } const uri = await captureRef(r, { format: 'png', quality: 1, width: w * 4, height: h * 4 }); if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'image/png' }); };
  return <View style={{ width: w, gap: 10 }}><View ref={r} collapsable={false} style={{ width: w, height: h, overflow: 'hidden', borderRadius: Platform.OS === 'web' ? 8 : 0 }}>{children}</View><Button quiet icon="share" onPress={() => void go().catch(() => {})}>{t('share')}</Button>{msg && <Note>{t('share_web')}</Note>}</View>;
}
export default function Wallpapers() {
  const { t } = useT(), d = useData(), liga = d.ours.filter((m) => m.competition === 'liga'), r = record(liga), W = 210, H = 440;
  return <Sub title={t('wallpapers')}><ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 16, paddingHorizontal: 20 }}>
    <Shareable w={W} h={H}><View style={{ flex: 1, backgroundColor: '#0B47C2', alignItems: 'center', justifyContent: 'center' }}><Scales c="#FFFFFF" o={0.350} k={1.300} /><Dragon s={170} c="#FFF" e="#0B47C2" /></View></Shareable>
    <Shareable w={W} h={H}><Night><View style={{ height: H }} /></Night></Shareable>
    <Shareable w={W} h={H}><View style={{ flex: 1, backgroundColor: '#061231', justifyContent: 'flex-end', padding: 18 }}><Scales c="#5C8BF5" o={0.350} k={0.800} /><T v="num" c="#FFF" style={{ fontSize: 120, lineHeight: 108 }}>1893</T><T v="h2" c="#C9D2E3">Invicta</T></View></Shareable>
    <Shareable w={W} h={H}><View style={{ flex: 1, flexDirection: 'row' }}>{[0, 1, 2, 3, 4].map((i) => <View key={i} style={{ flex: 1, backgroundColor: i % 2 ? '#FFF' : '#0B47C2' }} />)}</View></Shareable></ScrollView>
    <Block title={t('share_card')}><Shareable w={300} h={300}><View style={{ flex: 1, backgroundColor: '#0B47C2', padding: 20, justifyContent: 'space-between' }}><Scales c="#FFFFFF" o={0.160} k={1.400} /><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T v="h2" c="#FFF">FC Porto · Liga {d.season.replace('-', '/')}</T><Dragon s={40} c="#FFF" e="#0B47C2" /></View><View><T v="num" c="#FFF" style={{ fontSize: 110, lineHeight: 100 }}>{r.w * 3 + r.d}</T><T v="h3" c="#FFF">{t('points')} · {t('record_line', { w: r.w, d: r.d, l: r.l })}</T><T v="small" c="#DCE6FF">{r.p} {t('apps').toLowerCase()} · {r.gf}–{r.ga} · Dragão Live</T></View></View></Shareable></Block></Sub>;
}
