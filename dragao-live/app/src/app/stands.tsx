import React, { useState } from 'react';
import { View } from 'react-native';
import { useData } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { toggle, useStore } from '@/lib/store';
import { Chip, Chips, Icon, Line, Sub, T } from '@/ui/kit';
import { useTheme } from '@/ui/theme';
import { record } from '@shared/stats';
import { team } from '@shared/teams';

export default function Stands() {
  const d = useData(), { t, day } = useT(), s = useStore(), th = useTheme(), seasons = [...new Set(d.all.map((m) => m.season))].reverse(), [x, set] = useState(seasons[0]), r = record(d.all.filter((m) => s.attended.includes(m.id)));
  return <Sub title={t('stands')} onBlue={<View style={{ marginTop: 6 }}><T v="num" c="#FFF">{s.attended.length}</T><T c="#DCE6FF">{r.p ? `${t('record_line', { w: r.w, d: r.d, l: r.l })} · ${r.gf}–${r.ga}` : t('stands_note')}</T></View>}><Chips>{seasons.map((y) => <Chip key={y} on={x === y} onPress={() => set(y)}>{y!.replace('-', '/')}</Chip>)}</Chips>
    {d.all.filter((m) => m.season === x && m.status === 'finished').reverse().map((m) => { const on = s.attended.includes(m.id); return <Line key={m.id} onPress={() => s.set({ attended: toggle(s.attended, m.id) })}><View role="checkbox" aria-checked={on} style={{ width: 28, height: 28, borderRadius: 4, borderWidth: 2, borderColor: on ? th.royal : th.soft, backgroundColor: on ? th.royal : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on && <Icon n="check" s={18} c="#FFF" />}</View><View style={{ flex: 1 }}><T v="h3">{team(m.home).short} {m.score!.join('–')} {team(m.away).short}</T><T v="small" soft>{day(m.date, { day: 'numeric', month: 'long', year: 'numeric' })}</T></View></Line>; })}</Sub>;
}
