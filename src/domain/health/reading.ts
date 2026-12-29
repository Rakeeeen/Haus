import { fatGrams, ORGANS, type Organ } from '@/domain/health/body';
import { shiftDay } from '@/domain/health/log';
import { usualNight } from '@/domain/health/night';
import type { Night, Stage, Watch } from '@/domain/health/watch';
import type { CalendarBlock } from '@/domain/work/blocks';

/** The figures said in words: what is weakest, what a gap means, how each night and stage should be read. */

/** The thing the day is shortest of: what the page speaks of first. */
export const weakestOf = (shares: Record<Organ, number>): Organ => ORGANS.reduce((low, organ) => (shares[organ] < shares[low] ? organ : low));

/** A brisk walk is about a hundred steps a minute. */
export const walkMinutes = (steps: number): number => Math.ceil(Math.max(0, steps) / 100);

const HOUR = 3_600_000;
/** A sleep window runs from six in the evening to six the next: a night is never cut in two. */
const WINDOW_STARTS_AT = 18;
/** When he means to be asleep by. */
const BEDTIME = 21;
const along = (hours: number): number => (hours - WINDOW_STARTS_AT) / 24;
/** Where a clock hour after midnight, or one of the evening, stands in a window, 0 to 1. */
const windowPlace = (hour: number): number => along(hour < WINDOW_STARTS_AT ? hour + 24 : hour);

/** His night: where it stands on a window, and the clock hours it runs between. */
export interface NightTime { from: number; to: number; start: number; end: number }

const nightBetween = (start: number, end: number): NightTime => ({ from: windowPlace(start), to: windowPlace(end), start, end });
const hourOf = (iso: string): number => new Date(iso).getHours() + new Date(iso).getMinutes() / 60;
const SLEEP_BLOCK = /\bsleep\b|(^|\s)(ال)?نوم(\s|$)/i;

/**
 * The night that ends on `day`: as he has actually been sleeping (the watch, domain/health/night); until it knows, as his
 * calendar has it (its "Sleep" block, the nearest to the day); with neither, nine to the day's Fajr ("HH:MM", half past
 * four if unknown).
 */
export function nightOf(watch: Watch | null, blocks: readonly CalendarBlock[], day: string, fajr: string | undefined): NightTime {
  const usual = usualNight(watch, day);
  if (usual) return nightBetween(usual.bed, usual.wake);
  const nights = blocks.filter((block) => SLEEP_BLOCK.test(block.title));
  const at = (iso: string) => Date.parse(iso);
  const noon = at(`${day}T12:00:00`);
  const [nearest] = [...nights].sort((a, b) => Math.abs(at(a.end) - noon) - Math.abs(at(b.end) - noon));
  if (nearest) return nightBetween(hourOf(nearest.start), hourOf(nearest.end));
  const [hour, minute] = (fajr ?? '04:30').split(':').map(Number);
  return nightBetween(BEDTIME, hour + minute / 60);
}

/** Whether most of what was slept in a day fell inside his night. */
export function onTime(day: SleepDay, night: { from: number; to: number }): boolean {
  const inside = day.spans.reduce((sum, span) => sum + Math.max(0, Math.min(span.to, night.to) - Math.max(span.from, night.from)), 0);
  const whole = day.spans.reduce((sum, span) => sum + span.to - span.from, 0);
  return whole > 0 && inside / whole >= 0.6;
}

/** One sleep inside a window: where it starts and ends along it, 0 to 1, and its own times. */
interface Span { from: number; to: number; start: string; end: string }
/** The window that ended on `day`: what was slept in it. */
export interface SleepDay { day: string; spans: Span[]; asleep: number }

export function sleepDays(watch: Watch | null, today: string, count: number): SleepDay[] {
  return Array.from({ length: count }, (_, i) => {
    const day = shiftDay(today, -i);
    const [year, month, date] = day.split('-').map(Number);
    const close = new Date(year, month - 1, date, WINDOW_STARTS_AT).getTime();
    const open = close - 24 * HOUR;
    const inside = (watch?.nights ?? []).filter((night) => Date.parse(night.end) > open && Date.parse(night.end) <= close);
    const place = (at: number) => Math.max(0, Math.min(1, (at - open) / (24 * HOUR)));
    return {
      day,
      spans: inside.map((night) => ({ from: place(Date.parse(night.start)), to: place(Date.parse(night.end)), start: night.start, end: night.end })),
      asleep: inside.reduce((sum, night) => sum + night.asleep, 0),
    };
  });
}

export type Verdict = 'low' | 'ok' | 'high';
/**
 * The share of a night an adult usually spends in a stage, percent. Light sleep has no line worth drawing. More deep or
 * dreaming sleep than usual is no fault; more time awake is.
 */
export const USUAL: Partial<Record<Stage['type'], readonly [number, number]>> = { DEEP: [13, 23], REM: [20, 25], AWAKE: [0, 10] };

export interface StageShare { type: Stage['type']; minutes: number; percent: number; verdict: Verdict | null }

const SHOWN: readonly Stage['type'][] = ['DEEP', 'REM', 'LIGHT', 'AWAKE'];

const verdictOf = (type: Stage['type'], percent: number, [low, high]: readonly [number, number]): Verdict => {
  if (type === 'AWAKE') return percent > high ? 'high' : 'ok';
  return percent < low ? 'low' : 'ok';
};

export function stageShares(night: Night): StageShare[] {
  const total = night.stages.reduce((sum, stage) => sum + stage.minutes, 0);
  if (!total) return [];
  return SHOWN.map((type) => {
    const minutes = night.stages.filter((stage) => stage.type === type).reduce((sum, stage) => sum + stage.minutes, 0);
    const percent = Math.round((minutes / total) * 100);
    const usual = USUAL[type];
    return { type, minutes, percent, verdict: usual ? verdictOf(type, percent, usual) : null };
  });
}

/**
 * The gap between burnt and eaten over the days that were closed (only those are whole), in grams of fat: positive is lost.
 * `eatenOn` is what a day's log adds up to.
 */
export function closedGap(watch: Watch | null, done: Record<string, boolean>, today: string, eatenOn: (day: string) => number): { days: number; grams: number } {
  const whole = Array.from({ length: 7 }, (_, i) => shiftDay(today, -i)).filter((day) => done[day] && watch?.days[day]?.burn && eatenOn(day) > 0);
  return { days: whole.length, grams: whole.reduce((sum, day) => sum + fatGrams(watch!.days[day].burn!, eatenOn(day)), 0) };
}

/** The last `count` days up to `today`, oldest first, each with what `valueOf` says of it. */
export const lastDays = <T,>(today: string, count: number, valueOf: (day: string) => T): { day: string; value: T }[] =>
  Array.from({ length: count }, (_, i) => shiftDay(today, i - count + 1)).map((day) => ({ day, value: valueOf(day) }));
