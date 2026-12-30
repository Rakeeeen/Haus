import { useHealthDay } from '@/data/useHealth';
import { entryOf, removeFood, saveFood } from '@/domain/health/foods';
import { usualMeal } from '@/domain/health/meals';
import { addEntries, copiedMeal, monthKeyOf, removeEntry, replaceEntry, writtenAgain } from '@/domain/health/log';
import { keepItem } from '@/data/trash';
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

  const remove = (entry: Entry) => {
    edit(tr('Removed {name}', { name: entry.name }), (month) => removeEntry(month, day, entry.id));
    keepItem('eaten', entry.name, { path: `dashboard/${monthKeyOf(day)}`, keys: [day, 'items'], value: { ...entry } });
  };

  const copy = (meal: Meal) => {
    const entries = copiedMeal(health.yesterday, meal, newId);
    edit(tr('Same as the day before'), (month) => addEntries(month, day, entries));
  };

  const change = (entry: Entry) => edit(tr('Changed {name}', { name: entry.name }), (month) => replaceEntry(month, day, entry));

  const usual = (meal: Meal) => usualMeal(health.months, meal, today);

  const addUsual = (meal: Meal) => {
    const entries = writtenAgain(usual(meal), newId);
    edit(tr('Your usual'), (month) => addEntries(month, day, entries));
  };

  /** One of his foods put right. What was already written keeps the calories it was written with. */
  const keepFood = (food: Food) => health.setFoods((foods) => saveFood(foods, food));

  const dropFood = (food: Food) => {
    const next = removeFood(health.foods, food.id);
    health.setFoods(() => next);
    keepItem('food', food.name, { path: 'dashboard/health_foods', keys: [], value: { ...food } });
    pushUndo({ label: tr('Removed {name}', { name: food.name }), undo: valueStep(health.setFoods, next, health.foods) });
  };

  const toggleDone = () => health.setDone((done) => ({ ...done, [day]: !done[day] }));

  return { ...health, add, change, remove, copy, usual, addUsual, keepFood, dropFood, toggleDone, newId };
}
