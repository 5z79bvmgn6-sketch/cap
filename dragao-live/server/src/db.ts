import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Match, MatchDetail, NewsItem, Player, Product, StandingRow } from '../../shared/types.ts';

export type Db = ReturnType<typeof openDb>;
export function openDb(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
  PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000;
  CREATE TABLE IF NOT EXISTS matches(id TEXT PRIMARY KEY, season TEXT, date TEXT, json TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS matches_date ON matches(date);
  CREATE TABLE IF NOT EXISTS details(match_id TEXT PRIMARY KEY, json TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS news(id TEXT PRIMARY KEY, published TEXT, json TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS news_pub ON news(published);
  CREATE TABLE IF NOT EXISTS translations(news_id TEXT, lang TEXT, title TEXT, summary TEXT, PRIMARY KEY(news_id, lang));
  CREATE TABLE IF NOT EXISTS kv(key TEXT PRIMARY KEY, json TEXT NOT NULL, at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS sources(id TEXT PRIMARY KEY, last_ok TEXT, last_try TEXT, error TEXT, failures INTEGER DEFAULT 0);
  CREATE TABLE IF NOT EXISTS devices(id TEXT PRIMARY KEY, secret TEXT NOT NULL, push_token TEXT UNIQUE, activity_token TEXT, lang TEXT, prefs TEXT, state TEXT, seen TEXT);
  CREATE TABLE IF NOT EXISTS sent(key TEXT, device TEXT REFERENCES devices(id) ON DELETE CASCADE, at TEXT, PRIMARY KEY(key, device));
  CREATE TABLE IF NOT EXISTS receipts(id TEXT PRIMARY KEY, device TEXT, at TEXT);
  CREATE TABLE IF NOT EXISTS votes(match_id TEXT, device TEXT REFERENCES devices(id) ON DELETE CASCADE, player TEXT, PRIMARY KEY(match_id, device));
  CREATE TABLE IF NOT EXISTS products(id TEXT PRIMARY KEY, json TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS wishes(product TEXT, device TEXT REFERENCES devices(id) ON DELETE CASCADE, PRIMARY KEY(product, device));`);
  const J = <T,>(rows: unknown[]) => (rows as { json: string }[]).map((r) => JSON.parse(r.json) as T);
  const now = () => new Date().toISOString();
  const tx = (fn: () => void) => { db.exec('BEGIN'); try { fn(); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } };
  const putMatch = db.prepare('INSERT INTO matches VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET date=excluded.date, json=excluded.json');
  const putNews = db.prepare('INSERT INTO news VALUES(?,?,?) ON CONFLICT(id) DO NOTHING');
  const putProduct = db.prepare('INSERT INTO products VALUES(?,?) ON CONFLICT(id) DO UPDATE SET json=excluded.json');
  return {
    raw: db, tx,
    matches: (season?: string) => J<Match>(season ? db.prepare('SELECT json FROM matches WHERE season=? ORDER BY date').all(season) : db.prepare('SELECT json FROM matches ORDER BY date').all()),
    saveMatches: (l: Match[]) => tx(() => l.forEach((m) => putMatch.run(m.id, m.season, m.date, JSON.stringify(m)))),
    detail: (id: string) => J<MatchDetail>(db.prepare('SELECT json FROM details WHERE match_id=?').all(id))[0],
    saveDetail: (d: MatchDetail) => void db.prepare('INSERT OR REPLACE INTO details VALUES(?,?)').run(d.matchId, JSON.stringify(d)),
    news: (limit = 300) => J<NewsItem>(db.prepare('SELECT json FROM news ORDER BY published DESC LIMIT ?').all(limit)),
    /** Renvoie uniquement les articles réellement nouveaux. */
    addNews: (l: NewsItem[]) => l.filter((n) => putNews.run(n.id, n.publishedAt, JSON.stringify(n)).changes > 0),
    translation: (id: string, lang: string) => db.prepare('SELECT title, summary FROM translations WHERE news_id=? AND lang=?').get(id, lang) as { title: string; summary: string | null } | undefined,
    saveTranslation: (id: string, lang: string, title: string, summary?: string) => void db.prepare('INSERT OR REPLACE INTO translations VALUES(?,?,?,?)').run(id, lang, title, summary ?? null),
    get: <T,>(key: string) => { const r = db.prepare('SELECT json, at FROM kv WHERE key=?').get(key) as { json: string; at: string } | undefined; return r && { value: JSON.parse(r.json) as T, at: r.at }; },
    set: (key: string, v: unknown) => void db.prepare('INSERT OR REPLACE INTO kv VALUES(?,?,?)').run(key, JSON.stringify(v), now()),
    sourceOk: (id: string) => void db.prepare('INSERT INTO sources VALUES(?,?,?,NULL,0) ON CONFLICT(id) DO UPDATE SET last_ok=excluded.last_ok,last_try=excluded.last_try,error=NULL,failures=0').run(id, now(), now()),
    sourceFail: (id: string, e: string) => void db.prepare('INSERT INTO sources VALUES(?,NULL,?,?,1) ON CONFLICT(id) DO UPDATE SET last_try=excluded.last_try,error=excluded.error,failures=failures+1').run(id, now(), e.slice(0, 200)),
    sources: () => db.prepare('SELECT * FROM sources ORDER BY id').all() as unknown as { id: string; last_ok: string | null; last_try: string; error: string | null; failures: number }[],
    products: () => J<Product>(db.prepare('SELECT json FROM products').all()),
    saveProducts: (l: Product[]) => tx(() => l.forEach((p) => putProduct.run(p.id, JSON.stringify(p)))),
  };
}
export type { StandingRow, Player };
