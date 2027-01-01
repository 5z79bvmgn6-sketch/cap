import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { useStore } from './store';

export const API = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');
const KEY = 'dragao.device';
// Le secret d'appareil va dans le trousseau ; le web n'en a pas.
const vault = Platform.OS === 'web'
  ? { get: () => AsyncStorage.getItem(KEY), set: (v: string) => AsyncStorage.setItem(KEY, v), del: () => AsyncStorage.removeItem(KEY) }
  : { get: () => SecureStore.getItemAsync(KEY), set: (v: string) => SecureStore.setItemAsync(KEY, v), del: () => SecureStore.deleteItemAsync(KEY) };

export class ApiError extends Error { constructor(public code: string, public status = 0) { super(code); } }
async function raw<T>(path: string, init: RequestInit & { timeout?: number } = {}): Promise<T> {
  if (!API) throw new ApiError('no_server');
  const c = new AbortController(), t = setTimeout(() => c.abort(), init.timeout ?? 12_000);
  try {
    const r = await fetch(`${API}${path}`, { ...init, signal: c.signal, headers: { ...(init.body ? { 'content-type': 'application/json' } : {}), ...init.headers } });
    if (!r.ok) throw new ApiError(((await r.json().catch(() => ({}))) as { error?: string }).error ?? 'http', r.status);
    return (await r.json()) as T;
  } catch (e) { throw e instanceof ApiError ? e : new ApiError('offline'); } finally { clearTimeout(t); }
}
let registering: Promise<string> | undefined;
const device = () => (registering ??= (async () => { const v = await vault.get(); if (v) return v; const d = await raw<{ id: string; secret: string }>('/v1/devices', { method: 'POST' }); await vault.set(`${d.id}:${d.secret}`); return `${d.id}:${d.secret}`; })().catch((e) => { registering = undefined; throw e; }));
async function auth<T>(path: string, method = 'GET', body?: unknown, timeout?: number): Promise<T> {
  const go = async () => raw<T>(path, { method, timeout, body: body === undefined ? undefined : JSON.stringify(body), headers: { authorization: `Device ${await device()}` } });
  try { return await go(); } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401) throw e;
    await vault.del(); registering = undefined; return go();
  }
}
export const api = { get: raw, auth };

export const syncPrefs = (tokens: { pushToken?: string | null; activityToken?: string | null } = {}) => {
  const { lang, sections, notif, attended, shirts, predictions, motm, quizBest, order, hidden } = useStore.getState();
  return auth('/v1/me', 'PUT', { lang, prefs: { sections, notif }, state: { attended, shirts, predictions, motm, quizBest, order, hidden }, ...tokens });
};
