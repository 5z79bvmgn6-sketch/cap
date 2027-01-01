import type { LiveActivity } from 'expo-widgets';
import type { Match } from '@shared/types';
import { isLive } from '@shared/stats';
import { team } from '@shared/teams';
import { MatchActivity, NextMatch, type ActivityProps, type NextProps } from '@/widgets/MatchActivity';
import { API, syncPrefs } from './api';

export async function updateWidget(p: NextProps) { NextMatch.updateSnapshot(p); }
let listening: string | undefined;
const send = (t: string | null) => { if (t && API) void syncPrefs({ activityToken: t }).catch(() => {}); };
/** L'activité démarre quand l'app est ouverte pendant un match ; ensuite le serveur la met à jour par APNs. */
export async function syncActivity(m: Match | undefined, scorer = '') {
  try {
    const open: LiveActivity<ActivityProps> | undefined = MatchActivity.getInstances()[0];
    if (!m || !(isLive(m) || m.status === 'finished')) return;
    const p: ActivityProps = { home: team(m.home).code, away: team(m.away).code, hs: m.score?.[0] ?? 0, as: m.score?.[1] ?? 0, minute: m.minute ?? 0, status: m.status, scorer };
    if (m.status === 'finished') { await open?.end('default', p); return; }
    const a = open ?? MatchActivity.start(p, `dragaolive://match/${m.id}`, new Date(Date.now() + 600_000));
    if (open) await open.update(p, new Date(Date.now() + 600_000));
    if (listening !== a.getId()) { listening = a.getId(); a.addPushTokenListener((e) => send(e.pushToken)); send(await a.getPushToken()); }
  } catch { /* activités désactivées par l'utilisateur ou iOS < 16.2 */ }
}
