/**
 * The water plant: today's glasses drawn as a plant in a pot (shared/water/PlantVector draws it). It grows with each
 * glass, buds at ten and flowers when the goal is met. Behind the day's pace its tooltip says it is thirsty.
 */
import { startOfWeek } from '@/domain/day';
import { getDayMoments, type PrayerTimes } from '@/domain/devotion/prayer';

export const WATER_GOAL = 12;
const BUD_AT = 10;
/** A glass behind the pace is no thirst at all; this many more is as thirsty as it gets. */
const GRACE_GLASSES = 1;
const THIRSTY_AFTER = 4;
/** The thirst from which the plant is called thirsty. */
const THIRSTY_FROM = 0.25;

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

/** What a day's plant says, for its tooltip and screen readers. `thirst` is from 0 (watered) to 1 (see `plantThirst`). */
export function plantWords(glasses: number, thirst = 0): string {
  const count = Math.max(0, glasses || 0);
  const mood = count >= WATER_GOAL ? ' · in bloom' : thirst >= THIRSTY_FROM ? ' · thirsty' : '';
  return `${count} of ${WATER_GOAL} glasses${mood}`;
}

/**
 * How thirsty the plant is now (0 to 1): how far the glasses are behind an even pace from Fajr to Maghrib. Never thirsty
 * once water has closed for the day (`resting`), or when the goal is met.
 */
export function plantThirst({ glasses, times, resting }: { glasses: number; times: PrayerTimes | undefined; resting: boolean }, now: Date = new Date()): number {
  if (resting || glasses >= WATER_GOAL) return 0;
  const { fajr, maghrib } = getDayMoments(times, now);
  const due = WATER_GOAL * clamp((now.getTime() - fajr) / (maghrib - fajr));
  return clamp((due - glasses - GRACE_GLASSES) / THIRSTY_AFTER);
}

export interface PlantDay {
  /** The day's key in the water history (`toDateString()`). */
  key: string;
  date: Date;
  glasses: number;
  /** The day still being drunk (or just closed). */
  current: boolean;
  /** A day of this week not reached yet. */
  ahead: boolean;
}

/**
 * The current water day's week, Saturday to Friday (the same week the analytics chart shows): each day keeps its place, the
 * days ahead are empty, and a new Saturday starts a bare sill. The current day's count is the live one.
 */
export function plantWeek(history: Readonly<Record<string, number>>, currentKey: string, currentGlasses: number): PlantDay[] {
  const today = new Date(currentKey);
  const saturday = startOfWeek(today);
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(saturday.getFullYear(), saturday.getMonth(), saturday.getDate() + i);
    const key = date.toDateString();
    const current = key === currentKey;
    const ahead = date.getTime() > today.getTime();
    return { key, date, current, ahead, glasses: current ? currentGlasses : ahead ? 0 : history[key] || 0 };
  });
}

/** Where the plant's parts stand on the icons' 1000 square, by how full the day is (0 to 1). */
export interface PlantGrowth {
  /** The stem's length as a share of full, and how far below its full height the top rides. */
  stem: number;
  drop: number;
  lowLeaf: boolean;
  highLeaf: boolean;
  head: 'sprout' | 'bud' | 'bloom';
}

const SOIL_Y = 636;
const TIP_FULL_Y = 224;
/** The top with nothing drunk. */
const TIP_EMPTY_Y = 520;
/** A leaf comes out once the stem has passed this far above its place. */
const LOW_LEAF_AT = 0.3;
const HIGH_LEAF_AT = 0.6;

export function plantGrowth(fill: number): PlantGrowth {
  const full = Math.min(1, Math.max(0, fill));
  const tip = TIP_EMPTY_Y + (TIP_FULL_Y - TIP_EMPTY_Y) * full;
  return {
    stem: Math.round(((SOIL_Y - tip) / (SOIL_Y - TIP_FULL_Y)) * 1000) / 1000,
    drop: Math.round(tip - TIP_FULL_Y),
    lowLeaf: full >= LOW_LEAF_AT,
    highLeaf: full >= HIGH_LEAF_AT,
    head: full >= 1 ? 'bloom' : full >= BUD_AT / WATER_GOAL ? 'bud' : 'sprout',
  };
}
