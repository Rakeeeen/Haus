import React, { useState } from 'react';
import { byWeight, kcalFor, searchFoods } from '@/domain/health/foods';
import { partsKcal, partsWeight, recipeFood } from '@/domain/health/recipe';
import type { Food, Ingredient } from '@/domain/health/types';
import { count } from '@/domain/health/words';
import { IngredientRow } from '@/features/health/components/panels/IngredientRow';
import { Button } from '@/ui/Button';
import { TextInput } from '@/ui/Form';
import { UnitField } from '@/ui/UnitField';
import { tr } from '@/lib/i18n';

const MATCHES = 4;

/**
 * A home recipe: what went into the pot, from his own weighed foods, and what the pot weighed cooked. From then on it is a
 * food like any other, eaten by the gram.
 */
export const RecipeFields: React.FC<{
  id?: string; title: string; food?: Food; foods: Food[]; newId: () => string; onSave: (food: Food, amount: number | null) => void;
}> = ({ id, title, food, foods, newId, onSave }) => {
  const [parts, setParts] = useState<Ingredient[]>(() => food?.parts ?? []);
  const [query, setQuery] = useState('');
  const [cooked, setCooked] = useState(() => String(food?.cooked ?? ''));
  const [amount, setAmount] = useState('');
  const pantry = foods.filter((one) => byWeight(one) && !one.parts);
  const matches = query.trim() ? searchFoods(pantry, query, new Map(), MATCHES) : [];
  const ate = food ? null : Number(amount);
  const ready = title !== '' && parts.length > 0 && partsKcal(parts) > 0 && (ate === null || ate > 0);
  const made = (): Food => ({ ...recipeFood(id ?? newId(), title, parts, Number(cooked) || undefined), ...(food?.last ? { last: food.last } : {}) });

  // Each thing is in the pot once; its weight is what is changed.
  const put = (one: Food) => {
    setParts((had) => (had.some((part) => part.name === one.name) ? had : [...had, { name: one.name, grams: 100, kcal100: one.kcal100! }]));
    setQuery('');
  };
  const weigh = (name: string, grams: number) => setParts((had) => had.map((part) => (part.name === name ? { ...part, grams } : part)));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (ready) onSave(made(), ate);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <TextInput font="sans" dir="auto" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tr('Add what went into it')} aria-label={tr('Add what went into it')}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (matches[0]) put(matches[0]); } }} />
      {matches.length > 0 && <div className="flex flex-wrap gap-2">{matches.map((one) => <Button key={one.id} size="sm" tone="outline" onClick={() => put(one)}>{one.name}</Button>)}</div>}
      {query.trim() !== '' && matches.length === 0 && <p className="text-[14px] text-ink-mute">{tr('Not among your weighed foods: add it as a food first.')}</p>}
      {parts.length > 0 && (
        <ul className="flex flex-col divide-y divide-ink/10">
          {parts.map((part) => <IngredientRow key={part.name} part={part} onGrams={(grams) => weigh(part.name, grams)} onRemove={() => setParts((had) => had.filter((other) => other.name !== part.name))} />)}
        </ul>
      )}
      <div className={`grid gap-3 ${food ? '' : 'grid-cols-2'}`}>
        <UnitField label={tr('Weight once cooked')} unit={tr('g')} value={cooked} onChange={setCooked} />
        {!food && <UnitField label={tr('Grams you ate')} unit={tr('g')} value={amount} onChange={setAmount} />}
      </div>
      {parts.length > 0 && <p className="text-[14px] text-ink-mute text-center">{tr('The whole pot: {g} g in, {n} kcal', { g: count(partsWeight(parts)), n: count(partsKcal(parts)) })}</p>}
      <Button type="submit" tone="ink" className="w-full" disabled={!ready}>
        {!ready ? tr('Name it, fill it and say what you ate') : ate === null ? tr('Save Changes') : tr('Add — {n} kcal', { n: count(kcalFor(made(), ate)) })}
      </Button>
    </form>
  );
};
