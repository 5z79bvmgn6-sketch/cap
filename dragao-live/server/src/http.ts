/** Récupération réseau bornée : délai, taille, reprise progressive. Aucune donnée personnelle dans l'en-tête. */
export async function fetchText(url: string, headers: Record<string, string> = {}, opts: { timeout?: number; max?: number; retries?: number } = {}): Promise<string> {
  const { timeout = 12_000, max = 8_000_000, retries = 2 } = opts;
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'DragaoLive/1.0', ...headers }, signal: AbortSignal.timeout(timeout) });
      if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { fatal: r.status >= 400 && r.status < 500 && r.status !== 429 });
      const t = await r.text();
      if (t.length > max) throw Object.assign(new Error('réponse trop volumineuse'), { fatal: true });
      return t;
    } catch (e) {
      if ((e as { fatal?: boolean }).fatal || i >= retries) throw e;
      await new Promise((s) => setTimeout(s, 500 * 3 ** i));
    }
  }
}
export const fetchJson = async <T,>(url: string, h?: Record<string, string>) => JSON.parse(await fetchText(url, h)) as T;
