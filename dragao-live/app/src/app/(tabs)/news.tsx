import React, { useEffect, useState } from 'react';
import { useT, type Key } from '@/lib/i18n';
import { useStore } from '@/lib/store';
import { useData } from '@/lib/data';
import { Chip, Chips, Fresh, go, Note, Screen } from '@/ui/kit';
import { NewsLine, useNews, useTranslations } from '@/ui/parts';
import type { Section } from '@shared/types';

export default function News() {
  const { t, lang } = useT(), { sections } = useStore(), { news: raw } = useData(), all = useNews(), [f, setF] = useState<Section | 'all' | 'official'>('all'), load = useTranslations((s) => s.load);
  useEffect(() => { void load(raw, lang); }, [raw, lang, load]);
  const l = all.filter((n) => f === 'all' || (f === 'official' ? n.kind === 'official' : n.section === f));
  return <Screen title={t('news')} refresh><Fresh /><Chips><Chip on={f === 'all'} onPress={() => setF('all')}>{t('all')}</Chip><Chip onPress={() => go('/mercato')}>{t('mercato')}</Chip><Chip on={f === 'official'} onPress={() => setF('official')}>{t('official')}</Chip>{sections.length > 1 && sections.map((s) => <Chip key={s} on={f === s} onPress={() => setF(s)}>{t(s as Key)}</Chip>)}</Chips>
    {l.length ? l.map((n, i) => <NewsLine key={n.id} n={n} big={!i} />) : <Note>{t('news_none')}</Note>}</Screen>;
}
