import { useColorScheme } from 'react-native';
import { useStore } from '@/lib/store';

const base = { royal: '#0B47C2', royalLit: '#2E6BF0', night: '#061231', silver: '#C9D2E3', white: '#FFFFFF', red: '#D92B3A', yellow: '#F2C230' };
export const DARK = { ...base, dark: true, bg: '#061231', surface: '#0C1F4D', sunk: '#040C23', ink: '#F3F6FF', soft: '#A9B8DE', line: 'rgba(169,184,222,0.18)', link: '#8DB2FF', tint: '#163A86' };
export const LIGHT: typeof DARK = { ...base, dark: false, bg: '#FFFFFF', surface: '#EDF2FD', sunk: '#DFE8FA', ink: '#0A1A45', soft: '#4B5D8C', line: 'rgba(10,26,69,0.13)', link: '#0B47C2', tint: '#D6E3FC' };
export type Theme = typeof DARK;

export function useTheme(): Theme {
  const sys = useColorScheme(), pref = useStore((s) => s.theme);
  return (pref === 'auto' ? sys !== 'light' : pref === 'dark') ? DARK : LIGHT;
}
/** Sofia Sans : une seule famille, du grand chiffre resserré au texte courant. */
export const F = { num: 'SofiaSansExtraCondensed_900Black', head: 'SofiaSansExtraCondensed_800ExtraBold', body: 'SofiaSans_400Regular', mid: 'SofiaSans_600SemiBold', bold: 'SofiaSans_800ExtraBold' };
export const GUTTER = 20;
