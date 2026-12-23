import { GREETINGS, type Line } from '@/constants/greetings';
import type { PrayerTimes } from '@/domain/devotion/prayer';
import { countdownWords, periodOf, poolFor, prayerCountdown, type Period } from '@/domain/greeting';
import { dayLine, type DayFacts } from '@/domain/dayLine';
import { drawFrom, validBag, type Bag } from '@/domain/shuffleBag';
import { byLang } from '@/lib/i18n';

/** The names Hamed is greeted by. */
const OWNER_NAMES = byLang(['Hamed', 'Ghorab', 'Shahyn', 'Rakeeen'], ['غُراب', 'بومي', 'حامد', 'ركين', 'شاهين']);

const BAGS_KEY = 'haus.greetingBags';

export interface GreetingParts {
  /** Which line this is: a new one fades in, while a countdown keeps its own and only its number moves. */
  id: string;
  before: string;
  /** The countdown's number and its word ("10", "دقايق"); null for a greeting. */
  count: { value: number; unit: string } | null;
  middle: string;
  name: string;
  after: string;
}

interface Drawn { period: Period; id: string; line: Line; name: string }

// Held for as long as the page is open, so a visit to another screen and back shows the same line.
let drawn: Drawn | null = null;

const readBags = (): Record<string, Bag> => {
  try { return JSON.parse(localStorage.getItem(BAGS_KEY) ?? '{}') as Record<string, Bag>; } catch { return {}; }
};

/** The next line of this pile, remembered on the device so none repeats until all of them have been seen. */
function drawLine(period: Period, now: Date): { id: string; line: Line } {
  const { key, pool } = poolFor(GREETINGS, period, now);
  const bags = readBags();
  const bag = drawFrom(validBag(bags[key], pool.length), pool.length);
  try { localStorage.setItem(BAGS_KEY, JSON.stringify({ ...bags, [key]: bag })); } catch { /* storage can be off: the line just isn't remembered */ }
  return { id: `${key}:${bag.current}`, line: pool[bag.current] };
}

/** Keeps the name on the same line as the word before it ("يا" never ends a line on a phone). */
const glued = (text: string) => text.replace(/ $/, '\u00a0');

/** The line for this part of the day: a new one when the page opens or the part changes, and the same one until then. */
function greetingFor(period: Period, names: readonly string[], now: Date): Drawn {
  if (drawn?.period === period && names.includes(drawn.name)) return drawn;
  const others = names.filter((n) => n !== drawn?.name);
  const from = others.length ? others : names;
  drawn = { period, ...drawLine(period, now), name: from[Math.floor(Math.random() * from.length)] };
  return drawn;
}

/**
 * The header line: what the day has to say (`domain/dayLine`), or else a greeting that follows the prayer times; and in
 * the quarter hour before a prayer, a countdown. A name
 * chosen in the settings is the one used; otherwise Hamed is greeted by one of his names, a guest by their first name.
 */
export function useGreeting({ isOwner, guestFirstName, chosenName, now, times, facts = null }: {
  isOwner: boolean; guestFirstName: string; chosenName?: string | null; now: Date; times: PrayerTimes | undefined; facts?: DayFacts | null;
}): GreetingParts {
  const names = chosenName ? [chosenName] : isOwner ? OWNER_NAMES : [guestFirstName];
  const period = periodOf(times, now);
  const greeting = greetingFor(period, names, now);
  const countdown = prayerCountdown(times, now);

  if (countdown) {
    const { before, unit, after } = countdownWords(countdown, byLang('en', 'ar'), now);
    return { id: `prayer:${countdown.prayer}`, before, count: { value: countdown.minutes, unit }, middle: glued(after), name: greeting.name, after: '' };
  }
  const told = dayLine(facts, period);
  const [before, after] = byLang(...(told?.line ?? greeting.line)).split('{name}');
  return { id: told?.key ?? greeting.id, before: glued(before), count: null, middle: '', name: greeting.name, after };
}
