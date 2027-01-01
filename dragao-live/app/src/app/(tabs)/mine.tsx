import React, { useState } from 'react';
import { View } from 'react-native';
import { useData } from '@/lib/data';
import { badges, points } from '@/lib/fan';
import { useT, type Key } from '@/lib/i18n';
import { useStore } from '@/lib/store';
import { Block, Chip, Chips, go, Icon, Line, Press, Scales, Screen, Switch, T, tap } from '@/ui/kit';
import { useGoal } from '@/ui/goal';
import { LANGS } from '@/ui/onboarding';
import { useTheme } from '@/ui/theme';
import Svg, { Path } from 'react-native-svg';
import { SCALE } from '@/ui/marks';
import { record } from '@shared/stats';
import { api, API } from '@/lib/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function Mine() {
  const s = useStore(), d = useData(), { t, l } = useT(), th = useTheme(), fire = useGoal((x) => x.fire), [sure, setSure] = useState(false);
  const seen = d.all.filter((m) => s.attended.includes(m.id)), r = record(seen), pts = points(s.predictions, d.all), B = badges(s, d.all);
  const big = (n: number, k: string) => <View style={{ flex: 1 }}><T v="num" c="#FFF">{n}</T><T v="small" c="#DCE6FF">{k}</T></View>;
  const row = (k: Key, path: string, sub?: string) => <Line key={path} onPress={() => go(path)}><View style={{ flex: 1 }}><T v="h3">{t(k)}</T>{sub && <T v="small" soft>{sub}</T>}</View><Icon n="next" s={20} c={th.soft} /></Line>;
  const wipe = async () => { if (!sure) { setSure(true); return; } if (API) await api.auth('/v1/me', 'DELETE').catch(() => {}); await AsyncStorage.clear(); s.set({ ...useStore.getInitialState(), ready: true }); };
  return <Screen title={t('mine')}>
    <View style={{ backgroundColor: th.royal, borderRadius: 8, overflow: 'hidden', padding: 20, flexDirection: 'row', gap: 12 }}><Scales c="#FFFFFF" o={0.180} k={1.300} />{big(seen.length, t('stands'))}{big(pts, t('points'))}{big(s.shirts.length, t('shirts'))}</View>
    <View style={{ marginTop: 10 }}>{row('assistant', '/assistant')}{row('predictions', '/predictions')}{row('quiz', '/quiz', s.quizBest ? `${t('best')}{colon}${s.quizBest}/10` : undefined)}{row('stands', '/stands', seen.length ? t('record_line', { w: r.w, d: r.d, l: r.l }) : undefined)}{row('shirts', '/shirts')}{row('wallpapers', '/wallpapers')}</View>
    <Block title={t('badges')}><View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 18 }}>{B.map((b) => <View key={b.id} style={{ width: '33.33%', alignItems: 'center', gap: 6, opacity: b.on ? 1 : 0.550, paddingHorizontal: 4 }}><View style={{ width: 54, height: 62, alignItems: 'center', justifyContent: 'center' }}><Svg width={54} height={62} viewBox="-1 -1 42 48" style={{ position: 'absolute' }}><Path d={SCALE} fill={b.on ? th.royal : 'transparent'} stroke={b.on ? '#5C8BF5' : th.soft} strokeWidth={1.400} /></Svg><T v="h2" c={b.on ? '#FFF' : th.soft} style={{ marginTop: -8 }}>{b.mark}</T></View><T v="tag" style={{ textAlign: 'center' }}>{l(b.name)}</T></View>)}</View></Block>
    <Block title={t('settings')}>{row('notifications', '/settings/notifications')}{row('home_layout', '/settings/home')}{row('sections', '/settings/sections')}{row('sources', '/sources')}
      <T v="h3" style={{ marginTop: 20 }}>{t('language')}</T><Chips>{LANGS.map(([id, n]) => <Chip key={id} on={s.lang === id} onPress={() => s.set({ lang: id })}>{n}</Chip>)}</Chips>
      <T v="h3" style={{ marginTop: 12 }}>{t('appearance')}</T><Chips>{(['auto', 'dark', 'light'] as const).map((k) => <Chip key={k} on={s.theme === k} onPress={() => s.set({ theme: k })}>{t(k)}</Chip>)}</Chips>
      <Line><T style={{ flex: 1 }}>{t('sound')}</T><Switch label={t('sound')} on={s.celebrate.sound} onChange={(v) => s.set({ celebrate: { ...s.celebrate, sound: v } })} /></Line>
      <Line><T style={{ flex: 1 }}>{t('haptics')}</T><Switch label={t('haptics')} on={s.celebrate.haptics} onChange={(v) => s.set({ celebrate: { ...s.celebrate, haptics: v } })} /></Line>
      <Line onPress={() => { tap('heavy'); fire({ home: 'porto', away: 'benfica', score: [1, 0], preview: true }); }}><T style={{ flex: 1 }}>{t('goal_preview')}</T><Icon n="play" s={20} c={th.link} /></Line>
      <Line onPress={() => void wipe()}><T c={sure ? th.red : undefined} style={{ flex: 1 }}>{t(sure ? 'delete_sure' : 'delete_data')}</T></Line></Block>
    <T v="small" soft style={{ marginTop: 24 }}>{t('on_indep')}</T></Screen>;
}
