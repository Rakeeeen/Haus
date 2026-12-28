/** What the advisor reads and what it answers. Figures and codes only: the words are the screen's (features/health/coach). */

/** One day as far as it is known; 0 where nothing was counted. */
export interface DayRecord {
  day: string;
  eaten: number;
  /** How many of its meals have something written. */
  meals: number;
  /** Minutes slept in the night that ended on this day. */
  asleep: number;
  /** The clock hour that night's sleep began, or null. */
  bed: number | null;
  steps: number;
  glasses: number;
  /** Minutes of focus. */
  focus: number;
}

interface Goals { budget: number; sleep: number; steps: number; glasses: number }

export interface Context {
  goals: Goals;
  /** The clock hour he means to be in bed by (his calendar's). */
  bedAt: number;
  /** The watch says his body has not come through. */
  tired: boolean;
  /** Exams are on, the next one if it is within a week, and the hour tonight's studying ends. */
  examDays: boolean;
  exam?: { name: string; days: number };
  studyUntil?: number;
  /** Days since he last weighed himself; null if never. */
  weighedAgo: number | null;
}

export type Records = (day: string) => DayRecord;
export type Pillar = 'sleep' | 'move' | 'food' | 'water';
