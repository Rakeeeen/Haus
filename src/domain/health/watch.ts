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
  /** `temp`: how far the night's skin temperature stood from what is usual for him, in degrees. */
  days: Record<string, { steps?: number; burn?: number; resting?: number; hrv?: number; temp?: number }>;
  /** His latest walks and other workouts, newest first. */
  workouts?: Workout[];
}

export interface Workout { start: string; type: string; name: string; minutes: number; kcal?: number; steps?: number; metres?: number }

/** A weighing of his, from the scale or an InBody sheet. */
export interface Weight { date: string; kg: number; source?: string }

/** One InBody result. */
export interface InBody { date: string; kg: number; bmi?: number; fatPercent?: number; muscleKg?: number; visceral?: number }

/** The watch's document as the screens may use it: its two lists are always there, whatever was saved. */
export function readWatch(saved: Watch | null): Watch | null {
  if (!saved || typeof saved !== 'object') return null;
  return { ...saved, nights: Array.isArray(saved.nights) ? saved.nights : [], days: saved.days ?? {} };
}
