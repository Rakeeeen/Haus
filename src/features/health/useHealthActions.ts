import { useHealthDay } from '@/data/useHealth';
import { entryOf, saveFood } from '@/domain/health/foods';
import { addEntries, copiedMeal, removeEntry, replaceEntry } from '@/domain/health/log';
import type { Entry, Food, Meal, MonthLog } from '@/domain/health/types';
import { tr } from '@/lib/i18n';
import { pushUndo, valueStep } from '@/lib/undoStack';

const newId = (): string => crypto.randomUUID();

/** What can be done to a day's food. Every change to the log can be taken back with ⌘Z. */
export function useHealthActions(day: string, today: string) {
  const health = useHealthDay(day, today);

  const edit = (label: string, next: (month: MonthLog) => MonthLog) => {
    health.setMonth(next);
    pushUndo({ label, undo: valueStep(health.setMonth, next(health.month), health.month) });
  };

  const add = (food: Food, amount: number, meal: Meal) => {
    const entry = entryOf(food, amount, meal, newId());
    edit(tr('Added {name}', { name: food.name }), (month) => addEntries(month, day, [entry]));
    health.setFoods((foods) => saveFood(foods, { ...food, last: amount }));
  };

  const remove = (entry: Entry) => edit(tr('Removed {name}', { name: entry.name }), (month) => removeEntry(month, day, entry.id));

  const copy = (meal: Meal) => {
    const entries = copiedMeal(health.yesterday, meal, newId);
    edit(tr('Same as the day before'), (month) => addEntries(month, day, entries));
  };

  const change = (entry: Entry) => edit(tr('Changed {name}', { name: entry.name }), (month) => replaceEntry(month, day, entry));

  const toggleDone = () => health.setDone((done) => ({ ...done, [day]: !done[day] }));

  return { ...health, add, change, remove, copy, toggleDone, newId };
}
