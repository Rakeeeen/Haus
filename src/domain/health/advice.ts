import { walkMinutes, type NightTime } from '@/domain/health/reading';
import { count, hourSaid, spoken } from '@/domain/health/words';
import { tr } from '@/lib/i18n';

/**
 * What to do now, and how he stands, each in one sentence, worked out from the day's figures, the hour and what the
 * calendar holds. Plain rules, the most pressing first: no model, nothing sent anywhere.
 */

export interface Facts {
  eaten: number; budget: number; asleep: number; sleepGoal: number; steps: number; stepGoal: number; glasses: number; glassGoal: number;
  /** Tonight's sleep, by his calendar. */
  night: NightTime;
  /** The next exam still ahead today or tomorrow, as an ISO time. */
  exam?: string;
  /** Exams are on: one within the coming days, or just sat. Sleep is off then, and the words say so. */
  examDays?: boolean;
  /** What his calendar has him doing now, other than sleeping. */
  doing?: string;
  /** His body has not come through: the watch's resting rate or variability is off his usual. */
  worn?: boolean;
  /** A fast: its daytime (nothing eaten or drunk until Maghrib) or a night beside it (the water is had then). */
  fast?: 'day' | 'night';
}

export interface Advice { action: string; state: string }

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

const examSaid = (exam: string): string => hourSaid(hourOf(new Date(exam)));

/** When to sleep, as it is said: the calendar's hour, or, in exams, when the studying is done. */
const bedSaid = ({ night, examDays }: Facts): string => (examDays ? tr('sleep as soon as your studying is done') : tr('be in bed at {bed}', { bed: hourSaid(night.start) }));

/** What to do when it is his time to be asleep and he is reading this. */
function actionAtNight({ exam, doing }: Facts): string {
  if (doing) return tr('It is your sleep time and you are on “{doing}”: finish what is in your hand, then sleep.', { doing });
  return exam ? tr('It is your sleep time: put the screen down, your exam is at {time}.', { time: examSaid(exam) }) : tr('It is your sleep time: put the screen down and sleep.');
}

function actionNow(facts: Facts, now: Date): string {
  const { eaten, budget, asleep, sleepGoal, steps, stepGoal, night, exam } = facts;
  const hour = hourOf(now);
  if (asleepHour(hour, night)) return actionAtNight(facts);
  const toBed = Math.round(((night.start - hour + 24) % 24) * 60);
  if (toBed <= 60) return tr('{time} to your bedtime: finish what is in your hand.', { time: spoken(toBed) });
  if (hour < 14 && facts.worn) return tr('Your body is still tired: take today easy and {bed}.', { bed: bedSaid(facts) });
  if (hour < 12 && asleep > 0 && asleep < sleepGoal - SHORT_BY) return tr('You only slept {time}: keep today light and {bed}.', { time: spoken(asleep), bed: bedSaid(facts) });
  // Until Maghrib there is nothing to eat, drink or walk off.
  if (facts.fast === 'day') return tr('You are fasting: leave the water and the walk for after Maghrib.');
  if (facts.fast === 'night' && facts.glasses < facts.glassGoal) return tr('Spread your water over the night: {n} glasses to go.', { n: facts.glassGoal - facts.glasses });
  const behind = behindOnWater(facts, hour);
  if (behind) return tr('Drink a glass of water now: you are {n} behind.', { n: behind });
  if (eaten > budget) return tr('You are {n} calories over: that is enough food for today.', { n: count(eaten - budget) });
  if (hour >= 13 && eaten === 0) return tr('Nothing is written for today: write what you ate.');
  if (hour >= 16 && steps < stepGoal * 0.7) return tr('Walk for {m} minutes: {n} steps to go.', { m: walkMinutes(stepGoal - steps), n: count(stepGoal - steps) });
  if (hour >= 18 && budget - eaten > 700) return tr('{n} calories are still yours: have a proper dinner.', { n: count(budget - eaten) });
  if (exam && hour >= 18) return tr('Your exam is at {time}: {bed}.', { time: examSaid(exam), bed: bedSaid(facts) });
  if (hour < 12 && eaten === 0) return tr('Have breakfast and write it.');
  if (behindOnSteps(facts, hour)) return tr('Walk for {m} minutes now: your steps are behind.', { m: Math.min(15, walkMinutes(stepGoal - steps)) });
  return tr('All is on track: carry on.');
}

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

export const adviceFor = (facts: Facts, now: Date = new Date()): Advice => ({ action: actionNow(facts, now), state: stateNow(facts, now) });
