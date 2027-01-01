import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { API, api } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { toggle, useStore } from '@/lib/store';
import { Button, Chip, Line, open, Shirt, Sub, T } from '@/ui/kit';
import type { Product } from '@shared/types';

export default function Shop() {
  const { t, lang } = useT(), { wishes, set } = useStore(), [items, setI] = useState<Product[]>([]);
  useEffect(() => { if (API) void api.get<{ items: Product[] }>('/v1/products').then((r) => setI(r.items)).catch(() => {}); }, []);
  const price = (n: number, c: string) => new Intl.NumberFormat(lang, { style: 'currency', currency: c }).format(n);
  const wish = (id: string) => { const on = wishes.includes(id); set({ wishes: toggle(wishes, id) }); void api.auth(`/v1/wishes/${encodeURIComponent(id)}`, on ? 'DELETE' : 'PUT').catch(() => {}); };
  return <Sub title={t('shop')} onBlue={<View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 4 }}>{([['#2E6BF0', '#FFFFFF'], ['#061231', '#0C1F4D'], ['#C9D2E3', '#F3F6FF']] as const).map(([a, b]) => <Shirt key={a} s={110} a={a} b={b} n={b === '#0C1F4D' ? undefined : 10} />)}</View>}>
    {items.length ? items.map((p) => <Line key={p.id} onPress={() => open(p.url)}><View style={{ flex: 1 }}><T v="h3">{p.title}</T><T v="small" soft>{p.available ? <>{p.salePrice ? <T v="small" soft style={{ textDecorationLine: 'line-through' }}>{price(p.price, p.currency)} </T> : null}{price(p.salePrice ?? p.price, p.currency)}</> : t('out_stock')}</T></View><Chip on={wishes.includes(p.id)} onPress={() => wish(p.id)}>{t(wishes.includes(p.id) ? 'followed' : 'follow')}</Chip></Line>) : <T soft style={{ marginTop: 20 }}>{t('shop_none')}</T>}
    <View style={{ gap: 10, marginTop: 24 }}><Button icon="out" onPress={() => open('https://store.fcporto.pt/')}>{t('shop_open')}</Button><Button quiet icon="out" onPress={() => open('https://www.fcporto.pt/')}>{t('tickets_open')}</Button></View></Sub>;
}
