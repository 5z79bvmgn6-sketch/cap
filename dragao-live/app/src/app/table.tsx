import React from 'react';
import { useData } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { Block, Source, Sub } from '@/ui/kit';
import { PartialTable, Table } from '@/ui/parts';

export default function FullTable() {
  const d = useData(), { t } = useT();
  return <Sub title={t('table')}>{!d.standings && d.partial && <><PartialTable /><Source s={d.partial.source} /></>}<Block first={!!d.standings} title={d.missing ? t('table_through', { n: d.through }) : t('table_full')}><Table rows={d.table} missing={d.missing} /><Source s={d.standings?.source ?? { name: 'openfootball', url: 'https://github.com/openfootball/football.json' }} /></Block></Sub>;
}
