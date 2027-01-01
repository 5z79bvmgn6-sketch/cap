import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { CATEGORIES, channelId } from '@shared/notifications';
import { API, syncPrefs } from './api';
import { useStore } from './store';

if (Platform.OS !== 'web') Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });

/** Android fige le son à la création du canal : on crée le canal choisi et on retire les anciens. */
export async function channels() {
  if (Platform.OS !== 'android') return;
  const { lang, notif } = useStore.getState(), keep = new Set<string>();
  for (const c of CATEGORIES) {
    const s = notif.sounds[c.id] ?? c.sound, id = channelId(c.id, s); keep.add(id);
    await Notifications.setNotificationChannelAsync(id, { name: c.label[lang], importance: s === 'none' ? Notifications.AndroidImportance.LOW : Notifications.AndroidImportance.HIGH, sound: s === 'none' ? null : s === 'default' ? 'default' : `${s}.wav`, vibrationPattern: c.id === 'goal' ? [0, 90, 60, 90, 60, 420] : [0, 180], lightColor: '#0B47C2' });
  }
  for (const c of (await Notifications.getNotificationChannelsAsync()) ?? []) if (/^[a-z_]+\.[a-z]+$/.test(c.id) && !keep.has(c.id)) await Notifications.deleteNotificationChannelAsync(c.id);
}
export type PushState = 'ok' | 'ask' | 'denied' | 'no_server' | 'unsupported';
export async function pushState(): Promise<PushState> {
  if (Platform.OS === 'web' || !Device.isDevice) return API ? 'unsupported' : 'no_server';
  const p = await Notifications.getPermissionsAsync();
  return p.granted ? (API ? 'ok' : 'no_server') : p.canAskAgain ? 'ask' : 'denied';
}
export async function enablePush(): Promise<PushState> {
  if (Platform.OS === 'web' || !Device.isDevice) return pushState();
  await channels();
  const p = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
  if (!p.granted) return 'denied';
  if (!API) return 'no_server';
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  await syncPrefs({ pushToken: data });
  return 'ok';
}
export const onNotificationTap = (fn: (path: string) => void) => {
  if (Platform.OS === 'web') return () => {};
  const s = Notifications.addNotificationResponseReceivedListener((r) => { const p = r.notification.request.content.data?.path; if (typeof p === 'string' && /^\/(match|news|shop)/.test(p)) fn(p); });
  return () => s.remove();
};
