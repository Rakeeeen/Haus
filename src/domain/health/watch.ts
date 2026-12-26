/** What the watch last told Haus (`dashboard/health_watch`). Times are ISO instants. */
export interface Stage { type: 'AWAKE' | 'LIGHT' | 'DEEP' | 'REM' | 'ASLEEP' | 'RESTLESS'; minutes: number }
export interface Night { start: string; end: string; asleep: number; stages: Stage[] }
export interface Watch {
  readAt: string;
  /** The newest rate; about a minute of samples up to it; and the hour up to it, a rate to each minute. Oldest first. */
  heart?: { bpm: number; at: string; recent?: number[]; trend?: number[] };
  /** What is usual for him at each hour of the day (the hour, 0 to 23, to beats a minute). */
  usual?: Record<string, number>;
  resting?: number;
  hrv?: number;
  nights: Night[];
  days: Record<string, { steps?: number; burn?: number }>;
}

/** One InBody result. */
export interface InBody { date: string; kg: number; bmi?: number; fatPercent?: number; muscleKg?: number; visceral?: number }
