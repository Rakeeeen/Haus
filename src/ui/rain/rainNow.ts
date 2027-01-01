import { SKIES, spellsOf, type DayParts, type Kind, type Sky, type Spell } from '@/ui/rain/rainWeather';

/** How long one spell takes to turn into the next (minutes): a downpour breaks faster than anything else changes. */
const turning = (kind: Kind): number => (kind === 'downpour' ? 0.7 : 2);

const dayNumber = (at: Date) => at.getFullYear() * 10000 + (at.getMonth() + 1) * 100 + at.getDate();

/** By ratio, not by sum, so a change from nearly nothing is heard as evenly as one between heavy rains. */
const between = (a: number, b: number, share: number) => a * (b / a) ** share;

let kept: { key: string; spells: Spell[] } | undefined;

/** The day's spells with the last of the day before in front, so midnight changes nothing at once. */
function around(now: Date, parts: DayParts): Spell[] {
  const key = `${dayNumber(now)}:${Object.values(parts).join()}`;
  if (kept?.key === key) return kept.spells;
  const before = new Date(now);
  before.setDate(before.getDate() - 1);
  const yesterday = spellsOf(dayNumber(before), parts);
  const last = yesterday[yesterday.length - 1];
  kept = { key, spells: [last, ...spellsOf(dayNumber(now), parts)] };
  return kept.spells;
}

/** The sky at `now`. */
export function skyAt(parts: DayParts, now: Date = new Date()): Sky & { kind: Kind } {
  const spells = around(now, parts);
  const minute = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60 + now.getMilliseconds() / 60000;
  const at = Math.max(1, spells.findIndex((spell, i) => i > 0 && minute < spell.to));
  const { kind, from } = spells[at];
  const was = SKIES[spells[at - 1].kind];
  const is = SKIES[kind];
  const share = Math.min(1, (minute - from) / turning(kind));
  return { kind, rate: between(was.rate, is.rate, share), births: between(was.births, is.births, share), gusts: between(was.gusts, is.gusts, share) };
}
