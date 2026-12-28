/** Hamed's food log. A day is the logical one (it rolls at 04:00, as water does); a month of days is one saved value. */
export const MEALS = ['breakfast', 'lunch', 'dinner', 'snacks', 'suhoor'] as const;
export type Meal = (typeof MEALS)[number];

/** One thing a home recipe is made of. */
export interface Ingredient { name: string; grams: number; kcal100: number }

export interface Food {
  id: string;
  name: string;
  /** Calories in 100 g; null where the food is only known by the serving. */
  kcal100: number | null;
  /** Calories in one serving, for what isn't weighed. */
  perServing?: number;
  /** What was last eaten of it: grams, or servings where it has no weight. */
  last?: number;
  /** A home recipe: what went into the pot, and what it weighed once cooked (their sum where not said). */
  parts?: Ingredient[];
  cooked?: number;
}

export interface Entry {
  id: string;
  meal: Meal;
  name: string;
  /** Grams eaten; null for a serving. */
  grams: number | null;
  /** How many servings, for what isn't weighed. */
  servings?: number;
  kcal: number;
  /** When it was written (ISO). Kept, never shown: for whoever reads the log to advise him. */
  at?: string;
}

export interface DayLog {
  items: Entry[];
}

/** `YYYY-MM-DD` → that day. */
export type MonthLog = Record<string, DayLog>;

/** The days closed with "done logging": only those count towards what is worked out later. */
export type DoneDays = Record<string, boolean>;

/** His goals for a day. Google's health service hands out none of them, so they are written in Haus. */
export interface HealthSettings {
  budget: number;
  steps?: number;
  /** Minutes of sleep. */
  sleep?: number;
}

export const DEFAULT_SETTINGS: HealthSettings = { budget: 2000 };
/** Until he writes his own: seven hours is his nine o'clock to four. */
export const DEFAULT_GOALS = { steps: 8000, sleep: 7 * 60 };
