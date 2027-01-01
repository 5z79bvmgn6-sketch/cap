import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { Freshness, Match, NewsItem, PartialStanding, Player, SourceRef, StandingRow } from '@shared/types';
import { mergeMatches, OPENFOOTBALL, parseOpenfootball, settle } from '@shared/openfootball';
import { completeThrough, homeMode, involves, isLive, lastMatch, missingResults, nextMatch, standings, type HomeMode } from '@shared/stats';
import { kickoff } from '@shared/time';
import snapshot from '@/data/snapshot.json';
import { API, api } from './api';

interface Payload {
  collectedAt: string; season: string; capabilities: { live: boolean; standings: boolean; shop: boolean; assistant: boolean };
  matches: Match[]; archive: Match[]; standings: { asOf: string; source: SourceRef; rows: StandingRow[] } | null; partial: PartialStanding | null;
  squad: { asOf: string; source: SourceRef; players: Player[] }; news: NewsItem[];
}
const SNAP = snapshot as unknown as Payload;
const CACHE = 'dragao.cache.v1';

interface Ctx extends Payload {
  fresh: Freshness; refreshing: boolean; offline: boolean; refresh: () => Promise<void>; now: number; mode: HomeMode;
  ours: Match[]; all: Match[]; next?: Match; last?: Match; live?: Match; table: StandingRow[]; missing: number; through: number; gaps: number; find: (id: string) => Match | undefined;
}
const C = createContext<Ctx>(null as unknown as Ctx);
export const useData = () => useContext(C);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [p, setP] = useState<Payload>(SNAP), [origin, setOrigin] = useState<Freshness['origin']>('snapshot');
  const [refreshing, setR] = useState(false), [offline, setOff] = useState(false), [now, setNow] = useState(Date.now);
  const busy = useRef(false);

  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true; setR(true);
    try {
      let next: Payload;
      if (API) next = await api.get<Payload>('/v1/bootstrap');
      else {
        // Sans serveur : résultats lus directement à la source publique, fusionnés avec ce qu'on sait déjà.
        const c = new AbortController(), t = setTimeout(() => c.abort(), 10_000);
        const r = await fetch(`${OPENFOOTBALL}/${SNAP.season}/pt.1.json`, { signal: c.signal }).finally(() => clearTimeout(t));
        if (!r.ok) throw new Error(String(r.status));
        next = { ...SNAP, matches: mergeMatches(SNAP.matches, parseOpenfootball(await r.json(), SNAP.season, 'liga')), collectedAt: new Date().toISOString() };
      }
      setP(next); setOrigin(API ? 'server' : 'direct'); setOff(false);
      void AsyncStorage.setItem(CACHE, JSON.stringify(next)).catch(() => {});
    } catch { setOff(true); } finally { busy.current = false; setR(false); setNow(Date.now()); }
  }, []);

  useEffect(() => {
    void (async () => {
      const c = await AsyncStorage.getItem(CACHE).catch(() => null);
      // Une mise à jour de l'app peut embarquer un instantané plus récent que le cache.
      if (c) try { const v = JSON.parse(c) as Payload; if (v.collectedAt > SNAP.collectedAt) { setP(v); setOrigin('cache'); } } catch { /* cache illisible : on garde l'instantané */ }
      await refresh();
    })();
    const s = AppState.addEventListener('change', (x) => { if (x === 'active') void refresh(); });
    return () => s.remove();
  }, [refresh]);

  const v = useMemo<Ctx>(() => {
    const matches = p.matches.map((m) => settle(m, now)), ours = matches.filter((m) => involves(m)), liga = matches.filter((m) => m.competition === 'liga');
    const all = [...p.archive, ...ours], { round: through, gaps } = completeThrough(liga);
    return { ...p, matches, ours, all, fresh: { collectedAt: p.collectedAt, origin }, refreshing, offline, refresh, now, mode: homeMode(matches, p.news, now), next: nextMatch(matches, now), last: lastMatch(ours), live: ours.find(isLive),
      table: p.standings?.rows ?? standings(missingResults(liga) ? liga.map((m) => (+m.round > through ? { ...m, status: 'scheduled' as const } : m)) : liga), through, gaps, missing: p.standings ? 0 : missingResults(liga), find: (id) => matches.find((m) => m.id === id) ?? p.archive.find((m) => m.id === id) };
  }, [p, origin, refreshing, offline, refresh, now]);

  // Rythme : 20 s pendant un match, 2 min à l'approche, 5 min sinon ; rien en arrière-plan.
  const near = v.live || (v.next && Math.abs(kickoff(v.next) - now) < 2 * 3600_000);
  const pace = API ? (v.live ? 20_000 : near ? 120_000 : 300_000) : 1_800_000;
  useEffect(() => { const t = setInterval(() => { if (AppState.currentState === 'active') void refresh(); }, pace); return () => clearInterval(t); }, [pace, refresh]);
  return <C.Provider value={v}>{children}</C.Provider>;
}
