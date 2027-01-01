import type { Random } from '@/ui/rain/rainPhysics';
import type { DayParts } from '@/ui/rain/rainWeather';
import { skyAt } from '@/ui/rain/rainNow';
import { advanceWind, stillWind, windAt, type Wind } from '@/ui/rain/rainWind';
import { fallDrops, type Drop } from '@/ui/rain/rainDrops';
import { fallSpray, type Bead } from '@/ui/rain/rainSplash';
import { fallDrips, keepOnLedges, type Drip } from '@/ui/rain/rainDrips';

/** The top of something rain can land on, in CSS pixels. Water that lands on it leaves from its foot. */
export interface Ledge { id: string; left: number; right: number; top: number; bottom: number }

export interface Point { x: number; y: number }

export interface Scene {
  width: number;
  height: number;
  ledges: Ledge[];
  /** The mouse, which rain cannot pass through; null when there is none over the page. */
  pointer: Point | null;
  /** The prayers the day's weather is weighed by. */
  day: DayParts;
  air: Wind;
  /** How far the rain has come in (0 to 1): it never starts all at once. */
  ramp: number;
  /** Births owed but not yet a whole drop. */
  owed: number;
  drops: Drop[];
  spray: Bead[];
  drips: Drip[];
  /** Water lying on each ledge, by its id, in mm³. */
  pools: Record<string, number>;
}

/** How long the rain takes to come to its full weight (s). */
const COMING_IN = 5;

/** Until the real prayer times come. */
const ANY_DAY: DayParts = { fajr: 5 * 60, sunrise: 6.5 * 60, dhuhr: 12 * 60, asr: 15 * 60, isha: 19 * 60 };

export const newScene = (width: number, height: number): Scene => ({
  width, height, ledges: [], pointer: null, day: ANY_DAY,
  air: stillWind(), ramp: 0, owed: 0, drops: [], spray: [], drips: [], pools: {},
});

export function setLedges(scene: Scene, ledges: Ledge[]): void {
  scene.ledges = ledges;
  keepOnLedges(scene);
}

/** Nothing is in the air, on a ledge or on its way down. */
export const isDry = ({ drops, spray, drips }: Scene): boolean => !drops.length && !spray.length && !drips.length;

/** A moment of the scene: how long since the last one (s), and the time now. */
export interface Moment { seconds: number; now: Date }

/** The scene a moment later. While it isn't `raining` nothing new comes, and what is there finishes its fall. */
export function stepScene(scene: Scene, { seconds, now }: Moment, raining: boolean, random: Random = Math.random): void {
  scene.ramp = raining ? Math.min(1, scene.ramp + seconds / COMING_IN) : 0;
  const { rate, births, gusts } = skyAt(scene.day, now);
  advanceWind(scene.air, seconds, { width: scene.width, every: gusts }, random);
  const wind = (x: number) => windAt(scene.air, x, scene.width);
  fallSpray(scene, seconds, wind);
  fallDrips(scene, seconds, raining, random);
  fallDrops(scene, { seconds, wind, rate, births }, random);
}
