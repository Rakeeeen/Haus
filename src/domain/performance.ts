/**
 * Whether Haus runs in full or light on this device (lib/performanceMode.ts reads the device and keeps the choice).
 * Light is the same Haus with less moving: rain only if asked for, no blur, clock hands that beat, a slower line boil, no springs.
 */

export type PerfChoice = 'auto' | 'full' | 'light';

export interface DeviceFacts {
  /** The graphics renderer's name; 'none' where there is no graphics card to draw with; null where the browser won't say. */
  graphics: string | null;
  cores: number | null;
  memoryGb: number | null;
}

/** Why Haus is light; null when it runs in full. */
export type LightReason = 'chosen' | 'no-graphics' | 'old-graphics' | 'weak' | 'slow' | null;

/** A device that was found slow, and which hardware it was then: changed hardware is judged afresh. */
export interface SlowVerdict { hardware: string; at: number }

/** After this a slow device is tried in full again (a new browser or driver may have cured it). */
const VERDICT_MS = 30 * 24 * 60 * 60 * 1000;
/** A frame that took longer than this was late (below 40 a second). */
const LATE_FRAME_MS = 25;
const LATE_SHARE = 0.2;
const MIN_FRAMES = 30;

const SOFTWARE = /swiftshader|llvmpipe|softpipe|basic render|software/i;
// Intel's HD 2000 to HD 6000 (2011 to 2015) and the unnumbered "HD Graphics" before and beside them, GMA, and Dell's old NVS
// chips. "UHD" and the three-figure HD 5xx / 6xx that came after are left to be measured.
const OLD_GRAPHICS = /\bHD Graphics [2-6]\d{3}\b|\bHD Graphics(?! ?[\dPK])|\bGMA\b|\bNVS [2-5]\d{3}M\b/i;

export const hardwareOf = ({ graphics, cores, memoryGb }: DeviceFacts): string => `${graphics ?? '?'}|${cores ?? '?'}|${memoryGb ?? '?'}`;

/** Apple's chips carry Haus in full (its browsers call every Mac and iPhone "Apple"), so they are never judged. */
const isApple = (facts: DeviceFacts) => /apple/i.test(facts.graphics ?? '');

/** What the hardware says by itself, without watching it run. */
function weaknessOf(facts: DeviceFacts): LightReason {
  if (isApple(facts)) return null;
  const { graphics, cores, memoryGb } = facts;
  if (graphics === 'none' || SOFTWARE.test(graphics ?? '')) return 'no-graphics';
  if (OLD_GRAPHICS.test(graphics ?? '')) return 'old-graphics';
  const fewCores = cores !== null && cores <= 2;
  const littleMemory = memoryGb !== null && memoryGb <= 2;
  const bothModest = cores !== null && memoryGb !== null && cores <= 4 && memoryGb <= 4;
  return fewCores || littleMemory || bothModest ? 'weak' : null;
}

const stillHolds = (verdict: SlowVerdict | null, facts: DeviceFacts, now: Date) =>
  !!verdict && verdict.hardware === hardwareOf(facts) && now.getTime() - verdict.at < VERDICT_MS;

export function lightReason(choice: PerfChoice, facts: DeviceFacts, verdict: SlowVerdict | null, now: Date = new Date()): LightReason {
  if (choice !== 'auto') return choice === 'light' ? 'chosen' : null;
  return weaknessOf(facts) ?? (stillHolds(verdict, facts, now) ? 'slow' : null);
}

/** Only a device that nothing else decides about, running in full, is worth timing. */
export const worthTiming = (choice: PerfChoice, facts: DeviceFacts, verdict: SlowVerdict | null, now: Date = new Date()): boolean =>
  choice === 'auto' && !isApple(facts) && lightReason(choice, facts, verdict, now) === null;

/** Whether the gaps between frames say the screen could not keep up. */
export function isSlow(gaps: readonly number[]): boolean {
  if (gaps.length < MIN_FRAMES) return false;
  return gaps.filter((gap) => gap > LATE_FRAME_MS).length / gaps.length > LATE_SHARE;
}
