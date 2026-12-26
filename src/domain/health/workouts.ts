import { tr } from '@/lib/i18n';
import type { Workout } from '@/domain/health/watch';

const NAMES: Record<string, () => string> = {
  WALKING: () => tr('Walk'), RUNNING: () => tr('Run'), BIKING: () => tr('Cycling'), SWIMMING: () => tr('Swim'), STRENGTH_TRAINING: () => tr('Strength'),
};

/** A workout in his words; one Haus has no word for keeps the watch's. */
export const workoutName = (workout: Workout): string => NAMES[workout.type]?.() ?? (workout.name || tr('Workout'));
