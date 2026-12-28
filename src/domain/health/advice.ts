import type { NightTime } from '@/domain/health/reading';
import { count, hourSaid, spoken } from '@/domain/health/words';
import { tr } from '@/lib/i18n';

/**
 * How he stands, in one sentence, worked out from the day's figures, the hour and what the calendar holds: what the heart
 * says under the pointer. What to do about it is the advisor's (domain/health/coach).
 */

export interface Facts {
  eaten: number; budget: number; asleep: number; sleepGoal: number; steps: number; stepGoal: number; glasses: number; glassGoal: number;
  /** Tonight's sleep, by his calendar. */
  night: NightTime;
  /** The next exam still ahead today or tomorrow, as an ISO time. */
  exam?: string;
  /** Exams are on: one within the coming days, or just sat. Sleep is off then, and the words say so. */
  examDays?: boolean;
  /** His body has not come through: the watch's resting rate or variability is off his usual. */
  worn?: boolean;
  /** A fast: its daytime (nothing eaten or drunk until Maghrib) or a night beside it (the water is had then). */
  fast?: 'day' | 'night';
}

/** A night this far under the goal is a short one. */
const SHORT_BY = 90;

const hourOf = (now: Date): number => now.getHours() + now.getMinutes() / 60;
/** Whether an hour is inside a night that may run past midnight. */
const asleepHour = (hour: number, { start, end }: NightTime): boolean => (start > end ? hour >= start || hour < end : hour >= start && hour < end);
/** How far through his waking day he is, 0 to 1. */
const dayGone = (hour: number, { start, end }: NightTime): number => Math.max(0, Math.min(1, (hour - end) / (start - end || 1)));
/** Behind where the hour says he should be: what both sentences measure by. */
const behindOnWater = ({ glasses, glassGoal, night, fast }: Facts, hour: number): number => {
  // A fast moves the water to the night: the day's pace says nothing then.
  if (fast) return 0;
  const behind = Math.round(glassGoal * dayGone(hour, night)) - glasses;
  return behind >= 2 ? behind : 0;
};
const behindOnSteps = ({ steps, stepGoal, night, fast }: Facts, hour: number): boolean => fast !== 'day' && steps < stepGoal * dayGone(hour, night) * 0.7;

/** The second half of how he stands: what is ahead, and what it asks of him. */
function aheadSaid(facts: Facts): string {
  if (facts.exam) return tr('Good luck in your exam.');
  return facts.examDays ? tr('These are exam days: sleep whenever your studying lets you.') : tr('Tomorrow, be in bed at {bed}.', { bed: hourSaid(facts.night.start) });
}

function stateNow(facts: Facts, now: Date): string {
  const { eaten, budget, asleep, sleepGoal, night } = facts;
  const hour = hourOf(now);
  // Up in his sleep time comes before anything the day's figures say: he is not "doing well" then.
  if (asleepHour(hour, night)) return `${tr('You are up in your sleep time.')} ${facts.exam || facts.examDays ? tr('Exams have your sleep out of place: get what you can.') : tr('Your body wants the night.')}`;
  const ahead = aheadSaid(facts);
  if (asleep > 0 && asleep < sleepGoal - SHORT_BY) return `${tr('You are tired: only {time} of sleep.', { time: spoken(asleep) })} ${ahead}`;
  if (facts.worn) return `${tr('Your body has not come through yet: your heart is working harder than usual.')} ${ahead}`;
  if (eaten > budget) return `${tr('A heavy day of food, {n} over.', { n: count(eaten - budget) })} ${tr('Start tomorrow light.')}`;
  const lagging = [behindOnWater(facts, hour) > 0 && tr('water'), behindOnSteps(facts, hour) && tr('walking')].filter(Boolean) as string[];
  if (lagging.length) return `${tr('You are all right, but behind on {what}.', { what: lagging.join(tr(' and ')) })} ${ahead}`;
  return `${tr('You are doing well today.')} ${ahead}`;
}

export const stateFor = (facts: Facts, now: Date = new Date()): string => stateNow(facts, now);
