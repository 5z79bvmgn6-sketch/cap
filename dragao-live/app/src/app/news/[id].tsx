import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { API } from '@/lib/api';
import { useData } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { Block, Button, Chip, Chips, Line, Note, open, Sub, T } from '@/ui/kit';
import { Kind, useTranslations } from '@/ui/parts';

export default function Article() {
  const { id } = useLocalSearchParams<{ id: string }>(), { news } = useData(), { t, when, lang } = useT(), n = news.find((x) => x.id === id), { map, load } = useTranslations(), [orig, setO] = useState(false);
  useEffect(() => { if (n) void load([n], lang); }, [n, lang, load]);
  if (!n) return <Sub title={t('not_found')}>{null}</Sub>;
  const tr = map[`${lang}:${n.id}`], show = !orig ? tr : undefined;
  return <Sub title={show?.title ?? n.title}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}><Kind k={n.kind} /><T v="small" soft>{n.source} · {when(n.publishedAt)}</T></View>
    {n.lang !== lang && (tr ? <Chips><Chip on={!orig} onPress={() => setO(false)}>{t('translated')}</Chip><Chip on={orig} onPress={() => setO(true)}>{t('original')}</Chip></Chips> : !API && <Note>{t('translate_none')}</Note>)}
    {(show?.summary ?? n.summary) && <T style={{ marginTop: 16, fontSize: 18, lineHeight: 27 }}>{show?.summary ?? n.summary}</T>}
    <View style={{ marginTop: 24 }}><Button icon="out" onPress={() => open(n.url)}>{t('open_source')}</Button></View>
    {n.related && <Block title={t('also_in')}>{n.related.map((r) => <Line key={r.url} onPress={() => open(r.url)}><View style={{ flex: 1, gap: 4 }}><T v="h3">{r.title}</T><View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Kind k={r.kind} /><T v="tag" soft>{r.source} · {when(r.publishedAt)}</T></View></View></Line>)}</Block>}</Sub>;
}
