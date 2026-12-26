import { shiftDay } from '@/domain/health/log';
import type { Watch } from '@/domain/health/watch';

/**
 * How his body has come through, from the resting heart rate and the variability between beats, each against what is usual
 * for him over the month before. A raised resting rate or a fallen variability is a body still busy: a short night, being
 * ill, a heavy day. A sign to go by, not a diagnosis.
 */
const WINDOW = 30;
/** Days of his own before there is a "usual" to speak of. */
const NEEDED = 7;
const RAISED = 5;
const FALLEN = 0.8;
/** Degrees of skin warmer than usual at which the night is not an ordinary one. */
const WARM = 1;

export interface Recovery {
  level: 'tired' | 'usual' | 'fresh';
  resting?: number; usualResting?: number; hrv?: number; usualHrv?: number;
  /** Skin temperature against his usual, in degrees. */
  temp?: number;
}

const median = (values: number[]): number | undefined => {
  if (values.length < NEEDED) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  const half = sorted.length >> 1;
  return Math.round(sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2);
};

/** Null until the watch has a day of today's or yesterday's and a week of days before it. */
export function recoveryOf(watch: Watch | null, today: string): Recovery | null {
  if (!watch) return null;
  const latest = [today, shiftDay(today, -1)].find((day) => watch.days[day]?.resting || watch.days[day]?.hrv);
  if (!latest) return null;
  const before = Array.from({ length: WINDOW }, (_, i) => watch.days[shiftDay(latest, -i - 1)]);
  const usualResting = median(before.map((day) => day?.resting).filter((v): v is number => !!v));
  const usualHrv = median(before.map((day) => day?.hrv).filter((v): v is number => !!v));
  if (!usualResting && !usualHrv) return null;
  const { resting, hrv, temp } = watch.days[latest];
  const restUp = resting && usualResting ? resting - usualResting : 0;
  const variability = hrv && usualHrv ? hrv / usualHrv : 1;
  const level = restUp >= RAISED || variability <= FALLEN || (temp ?? 0) >= WARM ? 'tired' : restUp <= -2 && variability >= 1.1 ? 'fresh' : 'usual';
  return { level, resting, usualResting, hrv, usualHrv, temp };
}
