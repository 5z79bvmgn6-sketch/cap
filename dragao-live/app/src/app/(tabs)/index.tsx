import React, { useState } from 'react';
import { View } from 'react-native';
import { useData } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { useStore, type Block as B } from '@/lib/store';
import { inMercato } from '@shared/stats';
import { HomeHero } from '@/ui/hero';
import { Block, Button, go, Note, Screen, T } from '@/ui/kit';
import { MatchLine, NewsLine, PartialTable, SeasonSkin, Today, useNews } from '@/ui/parts';
import { useTheme } from '@/ui/theme';

export default function Home() {
  const d = useData(), { t } = useT(), th = useTheme(), { order, hidden } = useStore(), news = useNews(), [w, setW] = useState(0);
  const moves = news.filter((n) => n.topic === 'transfer' || n.topic === 'contract'), flash = d.mode === 'announcement' ? news.find((n) => n.kind === 'official' && n.section === 'first') : undefined;
  // L'accueil suit l'actualité : le mercato ou le match remontent, le choix de l'utilisateur règle le reste.
  const boost: B[] = d.mode === 'mercato' ? ['mercato'] : d.mode === 'matchday' || d.mode === 'live' ? ['absences'] : [];
  const blocks = [...boost.filter((b) => moves.length || b !== 'mercato'), ...order.filter((b) => !boost.includes(b))].filter((b) => !hidden.includes(b));
  const V: Record<B, () => React.ReactNode> = {
    last: () => d.last && <Block key="last" title={t('last_result')} more={t('results')} onMore={() => go('/matches')}><MatchLine m={d.last} comp />{d.last.scorers && <Note>{d.last.scorers.join(', ')}</Note>}</Block>,
    season: () => <Block key="season" title={t('season_skin')}><T soft style={{ marginBottom: 14 }}>{t('season_hint')}</T><View onLayout={(e) => setW(e.nativeEvent.layout.width)}>{w > 0 && <SeasonSkin w={w} />}</View></Block>,
    table: () => <Block key="table" title={t('table')} more={t('see_all')} onMore={() => go('/table')}><PartialTable /></Block>,
    news: () => <Block key="news" title={t('news')} more={t('see_all')} onMore={() => go('/news')}>{news.length ? news.filter((n) => n !== flash && (d.mode !== 'mercato' || !moves.includes(n))).slice(0, 4).map((n, i) => <NewsLine key={n.id} n={n} big={!i} />) : <Note>{t('news_none')}</Note>}</Block>,
    mercato: () => (moves.length > 0 && inMercato(d.now)) || d.mode === 'mercato' ? <Block key="mercato" title={t('mercato')} more={t('see_all')} onMore={() => go('/mercato')}>{moves.slice(0, 3).map((n) => <NewsLine key={n.id} n={n} />)}</Block> : null,
    absences: () => <Block key="absences" title={t('absences')}><Absences /></Block>,
    today: () => <Block key="today" title={t('on_this_day')}><Today /></Block>,
  };
  return <Screen title="Dragão Live" hero={<HomeHero />} refresh>
    {flash && <View style={{ marginTop: 20, borderRadius: 6, backgroundColor: th.royal, paddingHorizontal: 16 }}><NewsLine n={flash} big onBlue /></View>}
    {blocks.map((b) => V[b]())}<View style={{ marginTop: 40 }}><Button quiet icon="gear" onPress={() => go('/settings/home')}>{t('home_layout')}</Button></View></Screen>;
}
function Absences() {
  const { t } = useT(), inj = useNews().filter((n) => n.topic === 'injury').slice(0, 3);
  return inj.length ? <>{inj.map((n) => <NewsLine key={n.id} n={n} />)}</> : <T soft>{t('absences_none')}</T>;
}
