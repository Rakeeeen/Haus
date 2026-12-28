import type { Entry, Food, Meal, MonthLog } from '@/domain/health/types';

/** How two names are compared: spelling marks and the Arabic letters people swap don't make two foods. */
export const plainName = (name: string): string =>
  name.trim().toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ');

export const byWeight = (food: Food): boolean => food.kcal100 !== null;

/** The calories of `amount` of a food: grams if it is weighed, servings if not. */
export const kcalFor = (food: Food, amount: number): number =>
  Math.round(byWeight(food) ? (food.kcal100! * amount) / 100 : (food.perServing ?? 0) * amount);

export const usualAmount = (food: Food): number => food.last ?? (byWeight(food) ? 100 : 1);

export const entryOf = (food: Food, amount: number, meal: Meal, id: string, now: Date = new Date()): Entry =>
  ({ id, meal, name: food.name, grams: byWeight(food) ? amount : null, ...(byWeight(food) ? {} : { servings: amount }), kcal: kcalFor(food, amount), at: now.toISOString() });

/** A food added or changed: one of each name, the newest first. */
export const saveFood = (foods: readonly Food[], food: Food): Food[] =>
  [food, ...foods.filter((other) => other.id !== food.id && plainName(other.name) !== plainName(food.name))];

export const removeFood = (foods: readonly Food[], id: string): Food[] => foods.filter((food) => food.id !== id);

/** How often each name was eaten at a meal (all meals if none is said). */
export function eatenCounts(months: readonly MonthLog[], meal?: Meal): Map<string, number> {
  const counts = new Map<string, number>();
  for (const month of months) {
    for (const day of Object.values(month)) {
      for (const item of day.items) {
        if (meal && item.meal !== meal) continue;
        const key = plainName(item.name);
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
  }
  return counts;
}

/** The foods matching what is typed, the ones eaten most first. */
export function searchFoods(foods: readonly Food[], query: string, counts: ReadonlyMap<string, number>, limit = 8): Food[] {
  const wanted = plainName(query);
  const found = wanted ? foods.filter((food) => plainName(food.name).includes(wanted)) : [...foods];
  return found.sort((a, b) => (counts.get(plainName(b.name)) ?? 0) - (counts.get(plainName(a.name)) ?? 0)).slice(0, limit);
}
