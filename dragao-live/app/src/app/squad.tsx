import React, { useState } from 'react';
import { View } from 'react-native';
import { useData } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { Block, Chip, Chips, go, Press, Shirt, Source, Sub, T } from '@/ui/kit';

export default function Squad() {
  const { squad } = useData(), { t } = useT(), [f, set] = useState<'all' | 'GK' | 'DF' | 'MF' | 'FW'>('all');
  return <Sub title={t('squad')}><Source s={squad.source} at={squad.asOf} /><Chips><Chip on={f === 'all'} onPress={() => set('all')}>{t('all')}</Chip>{(['GK', 'DF', 'MF', 'FW'] as const).map((p) => <Chip key={p} on={f === p} onPress={() => set(p)}>{t(p)}</Chip>)}<Chip onPress={() => go('/compare')}>{t('compare')}</Chip></Chips>
    {(['GK', 'DF', 'MF', 'FW'] as const).filter((p) => f === 'all' || f === p).map((p, i) => <Block key={p} first={!i} title={t(p)}><View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 18 }}>{squad.players.filter((x) => x.pos === p).sort((a, b) => (a.number ?? 99) - (b.number ?? 99)).map((x) => <Press key={x.id} onPress={() => go(`/player/${x.id}`)} style={{ width: '33.33%', alignItems: 'center', gap: 6 }}><Shirt n={x.number} s={82} a={p === 'GK' ? '#C9D2E3' : undefined} /><T v="mid" numberOfLines={2} style={{ textAlign: 'center', paddingHorizontal: 4 }}>{x.name}</T></Press>)}</View></Block>)}</Sub>;
}
