/** Lisbonne = UTC en hiver, UTC+1 entre le dernier dimanche de mars et celui d'octobre (bascule à 01:00 UTC). */
function lastSunday(y: number, m: number): number {
  const d = new Date(Date.UTC(y, m + 1, 0));
  return Date.UTC(y, m, d.getUTCDate() - d.getUTCDay(), 1);
}
export function lisbonOffset(utc: number): number {
  const y = new Date(utc).getUTCFullYear();
  return utc >= lastSunday(y, 2) && utc < lastSunday(y, 9) ? 3600_000 : 0;
}
/** Coup d'envoi en UTC. Sans heure connue, midi : utilisable pour trier, jamais pour un compte à rebours à la seconde. */
export function kickoff(m: { date: string; time?: string }): number {
  const naive = Date.parse(`${m.date}T${m.time ?? '12:00'}:00Z`);
  return naive - lisbonOffset(naive - 3600_000);
}
export function lisbonDate(utc: number): string {
  return new Date(utc + lisbonOffset(utc)).toISOString().slice(0, 10);
}
