import type { Meal } from '@/domain/health/types';

/** Each meal's own shade, the same in the day's bar and beside its name. */
export const MEAL_INK: Record<Meal, string> = {
  breakfast: 'var(--ink)',
  lunch: 'var(--sepia-mark)',
  dinner: 'color-mix(in srgb, var(--sepia-mark) 50%, var(--paper-dark))',
  snacks: 'color-mix(in srgb, var(--ink) 40%, var(--paper-dark))',
  suhoor: 'color-mix(in srgb, var(--sepia-mark) 50%, var(--ink))',
};
