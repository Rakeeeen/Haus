import type { Meal } from '@/domain/health/types';
import { tr } from '@/lib/i18n';

const NAMES: Record<Meal, () => string> = { breakfast: () => tr('Breakfast'), lunch: () => tr('Lunch'), dinner: () => tr('Dinner'), snacks: () => tr('Snacks'), suhoor: () => tr('Suhoor') };

export const mealName = (meal: Meal): string => NAMES[meal]();
