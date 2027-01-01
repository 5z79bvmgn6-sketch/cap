export type Lang = 'pt' | 'fr' | 'en';
export type L10n = Record<Lang, string>;

/** `unknown` : la date est passée mais aucune source n'a transmis de score. On ne devine jamais. */
export type MatchStatus = 'scheduled' | 'live' | 'halftime' | 'finished' | 'postponed' | 'unknown';
export type CompetitionId = 'liga' | 'taca' | 'tacaliga' | 'supertaca' | 'ucl' | 'uel' | 'uecl' | 'other';

export interface SourceRef { name: string; url?: string }

export interface Match {
  id: string;
  season: string;
  competition: CompetitionId;
  round: string;
  /** AAAA-MM-JJ, calendrier de Lisbonne */
  date: string;
  /** HH:MM heure de Lisbonne ; absent si non communiqué */
  time?: string;
  home: string;
  away: string;
  status: MatchStatus;
  /** chaîne au Portugal, si une source l'a annoncée */
  tv?: string;
  score?: [number, number];
  ht?: [number, number];
  minute?: number;
  venue?: string;
  source: SourceRef;
  /** La date ou l'heure n'est pas confirmée par une source officielle */
  tentative?: boolean;
  scorers?: string[];
  /** On ne sait pas encore qui reçoit */
  sideTbc?: boolean;
}

export type EventType = 'goal' | 'own_goal' | 'penalty' | 'missed_penalty' | 'yellow' | 'red' | 'sub' | 'var';
export interface MatchEvent {
  id: string; minute: number; extra?: number; type: EventType;
  team: string; player?: string; related?: string; detail?: string;
}
export interface Shot { x: number; y: number; team: string; goal: boolean; xg?: number }
export interface LineupPlayer { id?: string; name: string; number?: number; pos?: string; rating?: number }
export interface Lineup { team: string; formation?: string; official: boolean; start: LineupPlayer[]; bench: LineupPlayer[] }
export interface Absence { player: string; team: string; kind: 'injury' | 'suspension' | 'doubt'; detail?: string }
export interface StatRow { key: string; home: number | null; away: number | null }
export interface MatchDetail {
  matchId: string; events: MatchEvent[]; stats: StatRow[]; lineups: Lineup[]; absences: Absence[];
  shots: Shot[]; updatedAt: string; source: SourceRef;
}

export interface StandingRow { pos: number; team: string; p: number; w: number; d: number; l: number; gf: number; ga: number; pts: number }
export interface PartialStanding { asOf: string; source: SourceRef; rows: StandingRow[] }

export type Section =
  | 'first' | 'women' | 'b' | 'youth' | 'basket' | 'handball' | 'hockey' | 'other'
  | 'board' | 'finance' | 'museum' | 'foundation' | 'shop' | 'tickets';

export type NewsKind = 'official' | 'reliable' | 'negotiation' | 'rumour' | 'denied' | 'report';
export type NewsTopic = 'transfer' | 'injury' | 'contract' | 'coach' | 'match' | 'board' | 'general';
export interface NewsItem {
  id: string; title: string; summary?: string; url: string; lang: string;
  source: string; tier: 1 | 2 | 3; publishedAt: string; section: Section; kind: NewsKind; topic: NewsTopic;
  /** autres articles traitant du même événement */
  related?: { source: string; url: string; title: string; publishedAt: string; kind: NewsKind }[];
  translation?: { title: string; summary?: string };
}

export interface Player {
  id: string; number?: number; name: string; pos: 'GK' | 'DF' | 'MF' | 'FW';
  nationality?: string; birth?: string; joined?: string; contract?: string;
  value?: { amount: string; source: string };
  stats?: { season: string; competition: CompetitionId; apps: number; minutes: number; goals: number; assists: number }[];
}

export interface Product { id: string; title: string; price: number; salePrice?: number; currency: string; available: boolean; url: string; image?: string; category?: string }

export interface Freshness { collectedAt: string; origin: 'server' | 'direct' | 'snapshot' | 'cache' }
