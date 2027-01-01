import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useT } from '@/lib/i18n';
import { enablePush, pushState, type PushState } from '@/lib/push';
import { useStore } from '@/lib/store';
import { play, useGoal } from '@/ui/goal';
import { Block, Button, Chip, Icon, Line, Press, Sub, Switch, T } from '@/ui/kit';
import { useTheme } from '@/ui/theme';
import { CATEGORIES, type Sound } from '@shared/notifications';

const SND: Sound[] = ['crowd', 'dragon', 'drum', 'whistle', 'title', 'default', 'none'];
export default function Notifs() {
  const { t, l } = useT(), { notif: n, set } = useStore(), th = useTheme(), fire = useGoal((s) => s.fire), [st, setSt] = useState<PushState>(), [open, setOpen] = useState<string>();
  useEffect(() => { void pushState().then(setSt); }, []);
  const up = (p: Partial<typeof n>) => set({ notif: { ...n, ...p } }), hour = (k: 'from' | 'to') => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><T soft style={{ width: 30 }}>{t(k)}</T>{([-1, 1] as const).map((d) => <React.Fragment key={d}>{d === 1 && <T v="h2" style={{ width: 62, textAlign: 'center' }}>{n.quiet[k]}</T>}<Press accessibilityLabel={`${t(k)} ${d > 0 ? '+' : '−'}`} onPress={() => up({ quiet: { ...n.quiet, [k]: `${String((+n.quiet[k].slice(0, 2) + d + 24) % 24).padStart(2, '0')}:00` } })} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 6, backgroundColor: th.surface }}><Icon n={d > 0 ? 'plus' : 'minus'} s={18} /></Press></React.Fragment>)}</View>;
  return <Sub title={t('notifications')}>{st === 'ask' ? <Button icon="bell" onPress={() => void enablePush().then(setSt).catch(() => setSt('no_server'))}>{t('allow_push')}</Button> : st && <T soft>{t(st === 'ok' ? 'push_ok' : st === 'denied' ? 'push_denied' : st === 'unsupported' ? 'unavailable' : 'push_noserver')}</T>}
    {(['sport', 'club', 'shop'] as const).map((g) => <Block key={g} title={t(`g_${g}`)}>{CATEGORIES.filter((c) => c.group === g).map((c) => { const s = n.sounds[c.id] ?? c.sound, on = !!n.enabled[c.id]; return <View key={c.id}><Line><Press accessibilityLabel={`${l(c.label)} ${t('sound')}`} onPress={() => setOpen(open === c.id ? undefined : c.id)} style={{ flex: 1, minHeight: 44, justifyContent: 'center' }}><T v="h3">{l(c.label)}</T><T v="small" c={th.link}>{t(`s_${s}`)}</T></Press><Switch label={l(c.label)} on={on} onChange={(v) => up({ enabled: { ...n.enabled, [c.id]: v } })} /></Line>
      {open === c.id && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 10 }}>{SND.map((x) => <Chip key={x} on={s === x} onPress={() => { up({ sounds: { ...n.sounds, [c.id]: x } }); play(x); }}>{t(`s_${x}`)}</Chip>)}</ScrollView>}</View>; })}</Block>)}
    <Block title={t('quiet')}><Line><T v="h3" style={{ flex: 1 }}>{t('quiet')}</T><Switch label={t('quiet')} on={n.quiet.on} onChange={(on) => up({ quiet: { ...n.quiet, on } })} /></Line>{n.quiet.on && <><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, paddingVertical: 14 }}>{hour('from')}{hour('to')}</View><Line><T style={{ flex: 1 }}>{t('quiet_goals')}</T><Switch label={t('quiet_goals')} on={n.quiet.exceptGoals} onChange={(v) => up({ quiet: { ...n.quiet, exceptGoals: v } })} /></Line></>}</Block>
    <View style={{ marginTop: 28 }}><Button quiet icon="play" onPress={() => fire({ home: 'porto', away: 'benfica', score: [1, 0], preview: true })}>{t('goal_preview')}</Button></View></Sub>;
}
