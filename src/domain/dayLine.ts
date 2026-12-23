/**
 * The header's line when the day has something to say: the most telling true thing about it, in one whole sentence with the
 * name. Nothing to say (or deep in the night) gives null, and the plain greeting stands. No network, no clock of its own.
 */
import { arabicCount, arabicDuration, GLASS, TASK } from '@/domain/arabicCount';
import type { Line } from '@/constants/greetings';
import type { Period } from '@/domain/greeting';

export interface DayFacts {
  /** Today's tasks still to do, and already done; and the open ones left from earlier days. */
  open: number;
  done: number;
  carried: number;
  focusMinutes: number;
  glasses: number;
  goal: number;
  /** The calendar block running now. */
  block: string | null;
}

export interface DayLine { key: string; line: Line }

const MORNING: readonly Period[] = ['dawn', 'morning', 'friday'];
const LATE: readonly Period[] = ['afternoon', 'golden', 'evening'];
const count = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);
const duration = (minutes: number) => (minutes < 60 ? `${minutes} minutes` : `${count(Math.floor(minutes / 60), 'hour', 'hours')}${minutes % 60 ? ` ${minutes % 60} minutes` : ''}`);
const said = (key: string, en: string, ar: string): DayLine => ({ key, line: [en, ar] });

/** Each thing worth saying, the most telling first; a rule says nothing by giving null. */
const RULES: ReadonlyArray<(facts: DayFacts, period: Period) => DayLine | null> = [
  ({ done, open, carried }) => (done > 0 && open === 0 && carried === 0
    ? said('cleared', 'Everything for today is done, {name}', 'خلّصت كل تاسكات النهاردة يا {name}') : null),
  ({ carried }, period) => (carried > 0 && MORNING.includes(period)
    ? said('carried', `${count(carried, 'task', 'tasks')} still waiting from earlier days, {name}`, `لسه عليك ${arabicCount(carried, TASK)} من أيام فاتت يا {name}`) : null),
  ({ open }, period) => (open > 0 && MORNING.includes(period)
    ? said('today', `Good morning, {name}. ${count(open, 'task', 'tasks')} today`, `صباح الخير يا {name}، عندك ${arabicCount(open, TASK)} النهاردة`) : null),
  ({ focusMinutes }) => (focusMinutes >= 60
    ? said('focus', `${duration(focusMinutes)} of focus today, {name}. Good work`, `ركّزت ${arabicDuration(focusMinutes)} النهاردة يا {name}، شغل حلو`) : null),
  ({ glasses, goal }) => (goal > 0 && glasses >= goal
    ? said('water', 'You finished today’s water, {name}', 'كمّلت مية النهاردة يا {name}') : null),
  ({ block }, period) => (block && period !== 'night' ? said(`block:${block}`, `It’s ${block} time, {name}`, `ده وقت ${block} يا {name}`) : null),
  ({ open }, period) => (open > 0 && LATE.includes(period)
    ? said('left', `${count(open, 'task', 'tasks')} left to close the day, {name}`, `فاضل ${arabicCount(open, TASK)} على قفلة اليوم يا {name}`) : null),
  ({ glasses, goal }, period) => (LATE.includes(period) && glasses > 0 && goal - glasses > 0
    ? said('thirsty', `${count(goal - glasses, 'glass', 'glasses')} of water to go, {name}`, `فاضل ${arabicCount(goal - glasses, GLASS)} على هدف المية يا {name}`) : null),
];

export function dayLine(facts: DayFacts | null, period: Period): DayLine | null {
  if (!facts || period === 'lateNight') return null;
  for (const rule of RULES) {
    const line = rule(facts, period);
    if (line) return line;
  }
  return null;
}

/** The block running at `now`: the one that started last, where two overlap. */
export function blockNow(blocks: ReadonlyArray<{ title: string; start: string; end: string }>, now: Date): string | null {
  const at = now.getTime();
  const running = blocks.filter((b) => Date.parse(b.start) <= at && at < Date.parse(b.end));
  running.sort((a, b) => Date.parse(b.start) - Date.parse(a.start));
  return running[0]?.title ?? null;
}
