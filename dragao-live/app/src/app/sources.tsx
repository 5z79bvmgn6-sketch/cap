import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { API, api } from '@/lib/api';
import { useData } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { Block, Fresh, Line, open, Sub, T } from '@/ui/kit';
import type { NewsKind } from '@shared/types';
import { Kind } from '@/ui/parts';
import { useTheme } from '@/ui/theme';

interface S { id: string; lastOk: string | null; ok: boolean }
export default function Sources() {
  const { t, when } = useT(), d = useData(), th = useTheme(), [l, set] = useState<S[]>([]);
  useEffect(() => { if (API) void api.get<S[]>('/v1/sources').then(set).catch(() => {}); }, []);
  const used = [...new Map([...d.ours.map((m) => m.source), d.squad.source, ...(d.partial ? [d.partial.source] : []), ...d.news.map((n) => ({ name: n.source, url: undefined }))].map((s) => [s.name, s])).values()];
  const cap = [['football-data.org', d.capabilities.standings], ['API-Football', d.capabilities.live], ['FC Porto Store', d.capabilities.shop], ['Assistant', d.capabilities.assistant]] as const;
  return <Sub title={t('sources')}><T>{t('src_intro')}</T><View style={{ marginTop: 10 }}><Fresh /></View><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 20 }}>{(['official', 'reliable', 'negotiation', 'rumour', 'denied'] as NewsKind[]).map((k) => <Kind key={k} k={k} />)}</View>
    <Block title={t('source')}>{used.map((s) => <Line key={s.name} onPress={s.url ? () => open(s.url) : undefined}><T v="h3" c={s.url ? th.link : undefined}>{s.name}</T></Line>)}</Block>
    <Block title={t('live')}>{cap.map(([n, on]) => <Line key={n}><T v="h3" style={{ flex: 1 }}>{n}</T><T soft>{t(on ? 'src_ok' : 'src_off')}</T></Line>)}{l.map((s) => <Line key={s.id}><T style={{ flex: 1 }}>{s.id}</T><T v="small" soft>{s.ok ? '' : `${t('src_err')} · `}{s.lastOk ? when(s.lastOk) : '–'}</T></Line>)}</Block></Sub>;
}
