/**
 * When a water reminder is worth sending. Not by the clock: the day's glasses are spread over the hours water can be drunk,
 * and he is asked only when behind that pace. Two glasses inside an hour buy the next hour whatever the pace says. Nothing
 * is read or sent here.
 */
import { byLang } from '@/lib/i18n';
import type { Notice } from '@/domain/notices';
import type { WaterPhase } from '@/domain/waterDay';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** The first two hours after Fajr are left alone, as waking hours. */
const WAKING_MS = 2 * HOUR;
/** A glass just drunk is left to settle, however far behind the day is. */
const RESPITE_MS = 40 * MINUTE;
/** Two glasses this close together keep it quiet through the hour after: until this long after the first of them. */
const PAIR_MS = HOUR;
const PAIR_QUIET_MS = 2 * HOUR;
/** Between two reminders: usually, when well behind, and when several in a row were not answered (he is likely away). */
const EVERY_MS = HOUR;
const SOONER_MS = 45 * MINUTE;
const AWAY_MS = 2 * HOUR;
const WELL_BEHIND = 3;
const UNANSWERED = 3;
/** How long a reminder is given before it is followed up. */
const NAG_MS = 10 * MINUTE;

/** What a water reminder is judged on. */
export interface WaterNow {
  now: Date; phase: Pick<WaterPhase, 'open' | 'late'>; fajr: number; maghrib: number; glasses: number; goal: number;
  /** When he woke today, as the watch knows it (domain/health/night). */
  woke?: number | null;
  /** A guest's day: asked until their water closes at midnight, not until Maghrib. */
  allDay?: boolean;
  /** A focus session is under way: what there is to say waits for its end. */
  focusing?: boolean;
  /** Reminders since the last glass. */
  unanswered?: number;
}

/** The stretch today's glasses are spread over: from waking to Maghrib (a guest's: midnight), or a fast's open night. */
function drinkingHours({ now, phase, fajr, maghrib, allDay, woke }: WaterNow): { from: number; to: number } {
  if (phase.late) {
    const evening = now.getTime() >= maghrib;
    return { from: evening ? maghrib : maghrib - DAY, to: evening ? fajr + DAY : fajr };
  }
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  // From when he woke (never before Fajr); without a watch, two hours after Fajr.
  return { from: woke ? Math.max(fajr, woke) : fajr + WAKING_MS, to: allDay ? midnight : maghrib };
}

/** Whole glasses behind the pace that would finish an hour before the stretch ends; 0 outside it, or with water shut. */
function behind(water: WaterNow): number {
  const { now, phase, glasses, goal } = water;
  const { from, to } = drinkingHours(water);
  const at = now.getTime();
  if (!phase.open || at < from || at >= to || glasses >= goal) return 0;
  const due = goal * Math.min(1, (at - from) / (to - HOUR - from));
  return Math.max(0, Math.floor(due - glasses));
}

const cups = (n: number): string => (n === 2 ? 'كوبايتين' : n > 10 ? `${n} كوباية` : `${n} كوبايات`);

function words(water: WaterNow, short: number): string {
  const { now, glasses, goal } = water;
  const hoursLeft = (drinkingHours(water).to - now.getTime()) / HOUR;
  // More than two an hour is not something to ask of anyone.
  if (goal - glasses > hoursLeft * 2) return byLang(`${glasses} of ${goal}, and little time left: drink what you comfortably can`, `شربت ${glasses} من ${goal} والوقت ضيّق: اشرب اللي تقدر عليه من غير ما تزنق نفسك`);
  if (!glasses) return byLang('No water yet today', 'لسه مفيش ولا كوباية النهاردة');
  if (short === 1) return byLang(`${glasses} of ${goal}: a glass now keeps you on pace`, `شربت ${glasses} من ${goal}، كوباية دلوقتي تخليك على معدلك`);
  if (short < WELL_BEHIND) return byLang(`${glasses} of ${goal}: ${short} behind`, `شربت ${glasses} من ${goal}، وراك ${cups(short)}`);
  return byLang(`${glasses} of ${goal}: ${short} behind. One now, the rest slowly`, `شربت ${glasses} من ${goal}، وراك ${cups(short)}. واحدة دلوقتي والباقي بالراحة`);
}

/** Whether the glasses seen lately (`drinks`, the latest last) have bought some quiet at `at`. */
function quietAfter(drinks: readonly number[], at: number): boolean {
  const [before, last] = drinks.length > 1 ? drinks.slice(-2) : [undefined, drinks[0]];
  if (last === undefined) return false;
  return at - last < RESPITE_MS || (before !== undefined && last - before <= PAIR_MS && at - before < PAIR_QUIET_MS);
}

/** A reminder, when one is due: `lastAt` is when the last was sent, `drinks` when glasses were lately seen drunk. */
export function waterNotice({ lastAt, drinks = [], ...water }: WaterNow & { lastAt: number; drinks?: readonly number[] }): Notice | null {
  const at = water.now.getTime();
  const short = behind(water);
  if (!short || water.focusing || quietAfter(drinks, at)) return null;
  const wait = (water.unanswered ?? 0) >= UNANSWERED ? AWAY_MS : short >= WELL_BEHIND ? SOONER_MS : EVERY_MS;
  if (at - lastAt < wait) return null;
  return { key: `water:${at}`, kind: 'water', title: byLang('Time for a glass of water', 'وقت كوباية مية'), body: words(water, short), to: 'water' };
}

const NAGS: (() => [string, string])[] = [
  () => [byLang('Really?', 'إيه يا جدع؟'), byLang('Ten minutes, and the glass hasn’t moved.', 'فاتت 10 دقايق والكوباية لسه مكانها.')],
  () => [byLang('Still waiting', 'لسه مستني إيه؟'), byLang('That water won’t drink itself.', 'المية مش هتشرب نفسها يا باشا.')],
  () => [byLang('Talking to myself?', 'هو أنا بكلم نفسي؟'), byLang('One glass. I believe in you.', 'كوباية واحدة بس، وأنا واثق فيك.')],
  () => [byLang('Are you a cactus?', 'انت صبّارة ولا إيه؟'), byLang('Even a cactus drinks now and then.', 'حتى الصبار بيشرب كل فين وفين.')],
];

/**
 * The teasing follow-up: a reminder asked at `askedAt`, with `had` glasses drunk by then, and not one more ten minutes
 * later. Only for the first unanswered one — after that he is likely busy or away. Its key names the reminder.
 */
export function waterNag({ askedAt, had, ...water }: WaterNow & { askedAt: number; had: number | null }): Notice | null {
  const since = water.now.getTime() - askedAt;
  if (!behind(water) || water.focusing || (water.unanswered ?? 0) > 1 || had === null || water.glasses > had || since < NAG_MS || since >= HOUR) return null;
  const [title, body] = NAGS[Math.floor(askedAt / HOUR) % NAGS.length]();
  return { key: `water-nag:${askedAt}`, kind: 'water', title, body, to: 'water' };
}
