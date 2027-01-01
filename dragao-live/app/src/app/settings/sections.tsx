import React from 'react';
import { useT } from '@/lib/i18n';
import { toggle, useStore } from '@/lib/store';
import { Line, Sub, Switch, T } from '@/ui/kit';
import { SECTIONS } from '@/ui/onboarding';

export default function Sections() {
  const { t } = useT(), { sections, set } = useStore();
  return <Sub title={t('sections')}><T soft>{t('on_sections_hint')}</T>{[{ id: 'first' as const, k: 'first' as const }, ...SECTIONS].map((s) => <Line key={s.id}><T v="h3" style={{ flex: 1 }}>{t(s.k)}</T><Switch label={t(s.k)} on={sections.includes(s.id)} onChange={() => set({ sections: toggle(sections, s.id) })} /></Line>)}</Sub>;
}
