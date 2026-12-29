import { dateKey } from '@/domain/health/log';
import type { Night, Watch } from '@/domain/health/watch';

/**
 * His night as the watch has seen it, not as anyone planned it: when he usually falls asleep and wakes, and when he woke
 * today. Sleep's page, the advisor and the water reminders go by this.
 */

/** A sleep shorter than this is a nap. */
const MAIN_MINUTES = 180;
/** How many recent nights say what is usual, and how few are too few to say. */
const RECENT = 14;
const ENOUGH = 5;

const hourOf = (iso: string): number => new Date(iso).getHours() + new Date(iso).getMinutes() / 60;
const median = (values: number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

const mainSleeps = (watch: Watch | null): Night[] => (watch?.nights ?? []).filter((night) => night.asleep >= MAIN_MINUTES);

/** The clock hours he usually sleeps and wakes at, going by the nights that ended before noon of `day`; null when too few. */
export function usualNight(watch: Watch | null, day: string): { bed: number; wake: number } | null {
  const before = Date.parse(`${day}T12:00:00`);
  const nights = mainSleeps(watch).filter((night) => Date.parse(night.end) < before).sort((a, b) => b.end.localeCompare(a.end)).slice(0, RECENT);
  if (nights.length < ENOUGH) return null;
  // Counted from six in the evening, so that falling asleep either side of midnight averages near midnight.
  const bed = median(nights.map((night) => (hourOf(night.start) + 6) % 24));
  return { bed: (bed + 18) % 24, wake: median(nights.map((night) => hourOf(night.end))) };
}

/** When he woke today (ms): the watch's own word, else his usual hour; null without a watch that knows either. */
export function wokeAt(watch: Watch | null, now: Date = new Date()): number | null {
  const today = dateKey(now);
  const ended = mainSleeps(watch).map((night) => Date.parse(night.end))
    .filter((end) => dateKey(new Date(end)) === today && end <= now.getTime());
  if (ended.length) return Math.min(...ended);
  const usual = usualNight(watch, today);
  return usual ? new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, Math.round(usual.wake * 60)).getTime() : null;
}
