import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales, getCalendars } from 'expo-localization';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Lang, Section } from '@shared/types';
import { defaultPrefs, type NotifPrefs } from '@shared/notifications';

export const HOME_BLOCKS = ['last', 'season', 'table', 'news', 'mercato', 'absences', 'today'] as const;
export type Block = (typeof HOME_BLOCKS)[number];
export interface Shirt { id: string; season: string; label: string; number: string; kind: 'home' | 'away' | 'third' | 'retro' }

interface State {
  ready: boolean; onboarded: boolean; lang: Lang; theme: 'auto' | 'dark' | 'light'; sections: Section[]; notif: NotifPrefs; celebrate: { sound: boolean; haptics: boolean };
  order: Block[]; hidden: Block[]; attended: string[]; shirts: Shirt[]; predictions: Record<string, [number, number]>; motm: Record<string, string>; quizBest: number; wishes: string[];
  set: (p: Partial<State>) => void;
}
const device = (): Lang => { const l = getLocales()[0]?.languageCode; return l === 'fr' || l === 'en' ? l : 'pt'; };
export const useStore = create<State>()(persist((set) => ({
  ready: false, onboarded: false, lang: device(), theme: 'auto', sections: ['first'], notif: defaultPrefs(getCalendars()[0]?.timeZone ?? 'Europe/Lisbon'), celebrate: { sound: true, haptics: true },
  order: [...HOME_BLOCKS], hidden: [], attended: [], shirts: [], predictions: {}, motm: {}, quizBest: 0, wishes: [],
  set: (p) => set(p),
}), {
  name: 'dragao.v1', version: 1, storage: createJSONStorage(() => AsyncStorage),
  partialize: ({ ready: _, set: __, ...s }) => s,
  // Un bloc ajouté dans une future version apparaît chez ceux qui avaient déjà réordonné leur accueil.
  merge: (saved, now) => { const s = { ...now, ...(saved as object) } as State; s.order = [...s.order.filter((b) => HOME_BLOCKS.includes(b)), ...HOME_BLOCKS.filter((b) => !s.order.includes(b))]; return s; },
  onRehydrateStorage: () => () => useStore.setState({ ready: true }),
}));
export const toggle = <T,>(l: T[], x: T) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);
