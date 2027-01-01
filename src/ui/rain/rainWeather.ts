import type { Random } from '@/ui/rain/rainPhysics';
import { seeded } from '@/ui/rain/rainSeed';

/**
 * What the sky does over a day: spell after spell, each as long as its kind really lasts (a downpour is short, a steady
 * rain stays), one leading to the next as they do (a downpour grows out of a steady rain and falls back into one). It is
 * all drawn from the date, so the same moment has the same weather on every device and after a reload.
 */
export type Kind = 'dripping' | 'drizzle' | 'steady' | 'downpour';

/** The day's prayers in minutes from midnight: what "where we are in the day" means here. */
export interface DayParts { fajr: number; sunrise: number; dhuhr: number; asr: number; isha: number }

/**
 * `rate` (mm an hour) sets how big the drops are; `births` how many there are, a second for each pixel of width; `gusts`
 * how many seconds of calm there are between gusts, on average.
 */
export interface Sky { rate: number; births: number; gusts: number }

export interface Spell { kind: Kind; from: number; to: number }

export const SKIES: Record<Kind, Sky> = {
  dripping: { rate: 0.3, births: 0.03, gusts: 110 },
  drizzle: { rate: 1, births: 0.16, gusts: 90 },
  steady: { rate: 5, births: 0.48, gusts: 70 },
  downpour: { rate: 25, births: 1.15, gusts: 35 },
};

/** How long each lasts, shortest and longest (minutes). */
export const LASTS: Record<Kind, [number, number]> = {
  dripping: [5, 20], drizzle: [20, 90], steady: [30, 150], downpour: [5, 20],
};

/** What can follow each, and how likely; the second of a pair is the heavier way. */
const AFTER: Record<Kind, Partial<Record<Kind, number>>> = {
  dripping: { drizzle: 0.8, steady: 0.2 },
  drizzle: { dripping: 0.4, steady: 0.6 },
  steady: { drizzle: 0.6, downpour: 0.4 },
  downpour: { steady: 0.8, drizzle: 0.2 },
};
const HEAVIER: Record<Kind, Kind[]> = { dripping: ['steady'], drizzle: ['steady'], steady: ['downpour'], downpour: ['steady'] };

/** How much likelier heavy weather is at this minute than on an even day: the night and dawn most, noon least. */
export function heaviness(minute: number, { fajr, sunrise, dhuhr, asr, isha }: DayParts): number {
  if (minute < fajr || minute >= isha) return 1.7;
  if (minute < sunrise) return 2;
  if (minute >= dhuhr && minute < asr) return 0.4;
  return 1;
}

function pick(after: Kind, weight: number, random: Random): Kind {
  const ways = (Object.entries(AFTER[after]) as [Kind, number][]).map(([kind, chance]) => [kind, HEAVIER[after].includes(kind) ? chance * weight : chance] as const);
  let left = random() * ways.reduce((sum, [, chance]) => sum + chance, 0);
  return (ways.find(([, chance]) => (left -= chance) <= 0) ?? ways[ways.length - 1])[0];
}

/** A day's spells, from midnight to midnight (`day` is its number, such as 20270101). */
export function spellsOf(day: number, parts: DayParts): Spell[] {
  const random = seeded(day);
  const spells: Spell[] = [];
  let kind: Kind = random() < 0.5 ? 'drizzle' : 'steady';
  for (let from = 0; from < 24 * 60; ) {
    const [least, most] = LASTS[kind];
    const to = Math.min(24 * 60, from + least + random() * (most - least));
    spells.push({ kind, from, to });
    kind = pick(kind, heaviness(to, parts), random);
    from = to;
  }
  return spells;
}
