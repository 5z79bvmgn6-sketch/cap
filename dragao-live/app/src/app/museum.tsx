import React, { useState } from 'react';
import { View } from 'react-native';
import { useData } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { Block, Button, Chip, Chips, go, Source, Sub, T } from '@/ui/kit';
import { Today } from '@/ui/parts';
import { useTheme } from '@/ui/theme';
import { CITY, countTitles, FIGURES, HONOURS, HONOURS_SOURCE, RIVALS, TIMELINE } from '@shared/history';
import { headToHead, record } from '@shared/stats';

export default function Museum() {
  const { t, l, day } = useT(), th = useTheme(), { all } = useData(), [tab, set] = useState<'honours' | 'history' | 'figures' | 'rivals' | 'city'>('honours'), [era, setEra] = useState(0);
  const eras = [0, 1950, 1980, 2000], until = [1949, 1979, 1999, 9999];
  return <Sub title={t('museum')} onBlue={<T c="#DCE6FF" style={{ marginTop: 6 }}>1893 – {new Date().getFullYear()}</T>}>
    <Chips>{(['honours', 'history', 'figures', 'rivals', 'city'] as const).map((k) => <Chip key={k} on={tab === k} onPress={() => set(k)}>{t(k)}</Chip>)}</Chips>
    {tab === 'honours' && <><View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginTop: 10 }}><T v="num" style={{ fontSize: 120, lineHeight: 108 }}>{countTitles()}</T><T v="h2" style={{ marginBottom: 10 }}>{t('titles')}</T></View>
      {(['national', 'international'] as const).map((s) => <Block key={s} title={t(s)}>{HONOURS.filter((h) => h.scope === s).map((h) => <View key={h.id} style={{ flexDirection: 'row', gap: 16, paddingVertical: 12, borderTopWidth: 1, borderColor: th.line }}><T v="num" style={{ width: 62, fontSize: 52, lineHeight: 52 }}>{h.years.length}</T><View style={{ flex: 1, gap: 3 }}><T v="h3">{l(h.name)}</T><T v="small" soft>{h.years.join(' · ')}</T></View></View>)}</Block>)}<Source s={HONOURS_SOURCE} /></>}
    {tab === 'history' && <><Chips>{['1893–1949', '1950–79', '1980–99', '2000–'].map((x, i) => <Chip key={x} on={era === i} onPress={() => setEra(i)}>{x}</Chip>)}</Chips>
      {TIMELINE.filter((m) => +m.date.slice(0, 4) >= eras[era]! && +m.date.slice(0, 4) <= until[era]!).map((m) => <View key={m.id} style={{ paddingVertical: 20, borderBottomWidth: 1, borderColor: th.line, gap: 4 }}><View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}><T v="num" c={m.kind === 'europe' ? th.link : undefined}>{m.date.slice(0, 4)}</T>{m.score && <T v="h1">{m.score}</T>}</View><T v="h2">{l(m.title)}</T><T v="small" soft>{m.date.length === 10 ? day(m.date, { day: 'numeric', month: 'long', year: 'numeric' }) : ''}{m.venue ? `${m.date.length === 10 ? ' · ' : ''}${m.venue}` : ''}</T><T>{l(m.text)}</T></View>)}</>}
    {tab === 'figures' && ([['player', 'players'], ['coach', 'coaches'], ['president', 'presidents']] as const).map(([r, k], i) => <Block key={r} first={!i} title={t(k)}>{FIGURES.filter((f) => f.role === r).map((f) => <View key={f.name} style={{ paddingVertical: 12, borderTopWidth: 1, borderColor: th.line }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}><T v="h3" style={{ flex: 1 }}>{f.name}</T>{f.years && <T v="small" soft>{f.years}</T>}</View><T>{l(f.text)}</T></View>)}</Block>)}
    {tab === 'rivals' && RIVALS.map((r, i) => { const x = record(headToHead(all, r.id)); return <Block key={r.id} first={!i} title={r.name}><T>{l(r.text)}</T><View style={{ flexDirection: 'row', gap: 24, marginTop: 12 }}>{([['win', x.w], ['draw', x.d], ['loss', x.l]] as const).map(([k, n]) => <View key={k}><T v="num">{n}</T><T v="small" soft>{t(k)}</T></View>)}</View><T v="small" soft style={{ marginTop: 8 }}>{t('h2h_since')}</T></Block>; })}
    {tab === 'city' && CITY.map((c) => <View key={c.word} style={{ paddingVertical: 18, borderBottomWidth: 1, borderColor: th.line, gap: 4 }}><T v="h1">{c.word}</T><T>{l(c.text)}</T></View>)}
    <Block title={t('on_this_day')}><Today /></Block><View style={{ marginTop: 24 }}><Button onPress={() => go('/quiz')}>{t('quiz')}</Button></View></Sub>;
}
