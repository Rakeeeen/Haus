import { mergeChange, same } from '@/domain/mergeChange';

/**
 * A change made before the server answered, as plain data, so it can be kept on the device until it can be sent — even
 * after the app was closed. `counted` marks one made as `prev => next`: its numbers are amounts added, not values set.
 */
export interface HeldStep { before: unknown; after: unknown; counted: boolean }

/** The values that count the day's water, live or filed: they never pass the day's goal (SPEC 5.5). */
export const WATER_COUNTS: readonly string[] = ['hydration_glasses', 'hydration_history'];

type Dict = Record<string, unknown>;
const isMap = (v: unknown): v is Dict => typeof v === 'object' && v !== null && !Array.isArray(v);
const hasIds = (v: unknown[]) => v.every((item) => isMap(item) && typeof item.id === 'string');

/** `current` with what a counted change added to each number; anything that isn't a number merges as usual. */
function addCounted(before: unknown, after: unknown, current: unknown, limit: number): unknown {
  if (same(before, after)) return current;
  if (typeof before === 'number' && typeof after === 'number' && typeof current === 'number') {
    const sum = Math.round((current + after - before) * 1e6) / 1e6;
    return Math.min(limit, after >= 0 ? Math.max(0, sum) : sum);
  }
  if (isMap(before) && isMap(after) && isMap(current)) {
    const result: Dict = { ...current };
    for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
      if (!(key in after)) delete result[key];
      // A number not there before counts from nothing: today's first glass adds to another device's.
      else if (typeof after[key] === 'number' && !(key in before)) result[key] = addCounted(0, after[key], current[key] ?? 0, limit);
      else if (!same(before[key], after[key])) result[key] = addCounted(before[key], after[key], current[key], limit);
    }
    return result;
  }
  // A list of fixed places (the week's seven days) adds place by place.
  if (Array.isArray(before) && Array.isArray(after) && Array.isArray(current)
    && before.length === after.length && after.length === current.length && !hasIds(after)) {
    return after.map((item, i) => addCounted(before[i], item, current[i], limit));
  }
  return mergeChange(before, after, current);
}

/** What `current` becomes with every held step put on it, in order; a count never passes `most`. */
export const replayHeld = (steps: readonly HeldStep[], current: unknown, most = Infinity): unknown => steps.reduce(
  (value, { before, after, counted }) => (counted ? addCounted(before, after, value, most) : mergeChange(before, after, value)),
  current,
);

/** `steps` with one more: joined to the last when it follows straight on from it and is of the same kind. */
export function holdStep(steps: readonly HeldStep[], step: HeldStep): HeldStep[] {
  const last = steps[steps.length - 1];
  return last && last.counted === step.counted && same(last.after, step.before)
    ? [...steps.slice(0, -1), { ...last, after: step.after }]
    : [...steps, step];
}
