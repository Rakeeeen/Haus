import type { Food, Ingredient } from '@/domain/health/types';

export const partsWeight = (parts: readonly Ingredient[]): number => parts.reduce((sum, part) => sum + part.grams, 0);
export const partKcal = (part: Ingredient): number => Math.round((part.grams * part.kcal100) / 100);
export const partsKcal = (parts: readonly Ingredient[]): number => parts.reduce((sum, part) => sum + partKcal(part), 0);

/**
 * A home recipe as a food of its own. Its calories in 100 g are the pot's over what the pot weighed cooked, which water
 * changes (rice swells, a stew cooks down); where that was not weighed, over what went in.
 */
export function recipeFood(id: string, name: string, parts: Ingredient[], cooked?: number): Food {
  const weight = cooked || partsWeight(parts);
  return { id, name: name.trim(), kcal100: weight ? Math.round((partsKcal(parts) / weight) * 100) : 0, parts, ...(cooked ? { cooked } : {}) };
}
