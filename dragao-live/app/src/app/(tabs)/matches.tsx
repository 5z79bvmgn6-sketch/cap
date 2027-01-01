import React, { useState } from 'react';
import { View } from 'react-native';
import { useData } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { Block, Button, Chip, Chips, FormLine, Fresh, go, Screen, T } from '@/ui/kit';
import { MatchLine } from '@/ui/parts';
import { form, record } from '@shared/stats';
import { kickoff } from '@shared/time';
import type { CompetitionId } from '@shared/types';

export default function Matches() {
  const d = useData(), { t, comp } = useT(), [tab, setTab] = useState<'next' | 'done' | 'old'>('next'), [c, setC] = useState<CompetitionId | 'all'>('all'), seasons = [...new Set(d.archive.map((m) => m.season))].reverse(), [s, setS] = useState(seasons[0]);
  const src = tab === 'old' ? d.archive.filter((m) => m.season === s) : d.ours.filter((m) => (tab === 'next' ? ['scheduled', 'live', 'halftime', 'postponed'] : ['finished', 'unknown']).includes(m.status));
  const comps = [...new Set(src.map((m) => m.competition))], l = src.filter((m) => c === 'all' || m.competition === c).sort((a, b) => (kickoff(a) - kickoff(b)) * (tab === 'next' ? 1 : -1)), r = record(src);
  return <Screen title={t('matches')} refresh><Fresh />
    <Chips>{([['next', 'calendar'], ['done', 'results'], ['old', 'archive']] as const).map(([k, n]) => <Chip key={k} on={tab === k} onPress={() => { setTab(k); setC('all'); }}>{t(n)}</Chip>)}</Chips>
    {tab === 'old' && <Chips>{seasons.map((x) => <Chip key={x} on={x === s} onPress={() => setS(x)}>{x.replace('-', '/')}</Chip>)}</Chips>}
    {tab !== 'old' && comps.length > 1 && <Chips><Chip on={c === 'all'} onPress={() => setC('all')}>{t('all_comps')}</Chip>{comps.map((x) => <Chip key={x} on={c === x} onPress={() => setC(x)}>{comp(x)}</Chip>)}</Chips>}
    {tab !== 'next' && r.p > 0 && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 }}><View><T v="h2">{t('record_line', { w: r.w, d: r.d, l: r.l })}</T><T v="small" soft>{r.gf}–{r.ga} · {t('goals').toLowerCase()}</T></View><FormLine l={form(src)} /></View>}
    {l.map((m) => <MatchLine key={m.id} m={m} comp={tab === 'next' && c === 'all'} />)}
    <Block title={t('table')}><Button quiet onPress={() => go('/table')}>{t('see_all')}</Button></Block></Screen>;
}
