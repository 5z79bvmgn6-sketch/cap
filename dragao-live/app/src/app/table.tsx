import React from 'react';
import { useData } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { Block, Note, Source, Sub } from '@/ui/kit';
import { Table } from '@/ui/parts';

export default function FullTable() {
  const d = useData(), { t, day } = useT();
  return <Sub title={t('table')}>{!d.standings && d.partial ? <><Table rows={d.partial.rows} missing={0} /><Note>{t('table_partial')} {d.partial.source.name}, {day(d.partial.asOf, { day: 'numeric', month: 'long' })}.</Note><Source s={d.partial.source} /></> : <Block first title={d.missing ? t('table_through', { n: d.through }) : t('table_full')}><Table rows={d.table} missing={d.missing} /><Source s={d.standings?.source ?? { name: 'openfootball', url: 'https://github.com/openfootball/football.json' }} /></Block>}</Sub>;
}
