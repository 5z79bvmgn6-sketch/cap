import React, { useState } from 'react';
import { useT } from '@/lib/i18n';
import { Chip, Chips, Note, Sub, T } from '@/ui/kit';
import { NewsLine, useNews } from '@/ui/parts';
import type { NewsKind } from '@shared/types';

export default function Mercato() {
  const { t } = useT(), all = useNews().filter((n) => n.topic === 'transfer' || n.topic === 'contract'), [f, set] = useState<NewsKind | 'all'>('all'), l = all.filter((n) => f === 'all' || n.kind === f || (f === 'reliable' && n.kind === 'report'));
  return <Sub title={t('mercato')} onBlue={<T c="#DCE6FF" style={{ marginTop: 8 }}>{t('mercato_note')}</T>}><Chips><Chip on={f === 'all'} onPress={() => set('all')}>{t('all')}</Chip>{(['official', 'negotiation', 'reliable', 'rumour', 'denied'] as const).map((k) => <Chip key={k} on={f === k} onPress={() => set(k)}>{t(`k_${k}`)}</Chip>)}</Chips>{l.length ? l.map((n) => <NewsLine key={n.id} n={n} />) : <Note>{t('mercato_none')}</Note>}</Sub>;
}
