import React, { useState } from 'react';
import { eatenCounts, plainName, searchFoods } from '@/domain/health/foods';
import type { Food, Meal, MonthLog } from '@/domain/health/types';
import { FoodRow } from '@/features/health/components/panels/FoodRow';
import { FoodForm } from '@/features/health/components/panels/FoodForm';
import { mealName } from '@/features/health/mealName';
import { AppModal } from '@/ui/AppModal';
import { Button } from '@/ui/Button';
import { TextInput } from '@/ui/Form';
import { Segmented } from '@/ui/Segmented';
import { tr } from '@/lib/i18n';

const SHOWN = 9;

/** Adding food: which meal, find it, and in. His foods lie side by side where there is room; one follows another. */
export const AddPanel: React.FC<{
  meals: Meal[]; meal: Meal; onMeal: (meal: Meal) => void; foods: Food[]; months: MonthLog[]; newId: () => string;
  onAdd: (food: Food, amount: number, meal: Meal) => void; onSaveFood: (food: Food) => void; onRemoveFood: (food: Food) => void;
  search?: React.Ref<HTMLInputElement>; inSheet?: boolean;
}> = ({ meals, meal, onMeal, foods, months, newId, onAdd, onSaveFood, onRemoveFood, search, inSheet = false }) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  // The form open over the list: for a food not yet his ('new'), or for one being put right.
  const [writing, setWriting] = useState<Food | 'new' | null>(null);
  const editing = writing === 'new' ? undefined : writing ?? undefined;
  const found = searchFoods(foods, query, eatenCounts(months, meal), SHOWN);
  const exact = foods.some((food) => plainName(food.name) === plainName(query));

  const add = (food: Food, amount: number) => {
    onAdd(food, amount, meal);
    setOpen(null);
    setWriting(null);
    setQuery('');
  };

  const save = (food: Food, amount: number | null) => {
    if (amount !== null) { add(food, amount); return; }
    onSaveFood(food);
    setWriting(null);
    setOpen(null);
  };
  const remove = (food: Food) => { onRemoveFood(food); setWriting(null); };

  // In the phone's sheet the form takes the adder's place, so it needs a way back; the dialog has its own way out.
  const form = writing && <FoodForm name={query} food={editing} foods={foods} newId={newId} onSave={save} onRemove={remove} onBack={inSheet ? () => setWriting(null) : undefined} />;
  if (writing && inSheet) return form;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="md:w-[360px] shrink-0"><Segmented options={meals.map((value) => ({ value, label: mealName(value) }))} value={meal} onChange={onMeal} /></div>
        <div className="flex-1 min-w-0">
          <TextInput ref={search} font="sans" dir="auto" value={query} onChange={(e) => { setQuery(e.target.value); setOpen(null); }}
            placeholder={tr('Search your foods')} aria-label={tr('Search your foods')}
            onKeyDown={(e) => { if (e.key === 'Enter' && found[0]) { e.preventDefault(); setOpen(found[0].id); } }} />
        </div>
        <Button tone={query.trim() !== '' && !exact ? 'ink' : 'outline'} onClick={() => setWriting('new')}>{query.trim() !== '' && !exact ? tr('New food: {name}', { name: query.trim() }) : tr('New food')}</Button>
      </div>
      <ul className="grid gap-x-6 gap-y-1 md:grid-cols-2 xl:grid-cols-3 items-start">
        {found.map((food) => <FoodRow key={food.id} food={food} open={open === food.id} onOpen={() => setOpen(open === food.id ? null : food.id)} onAdd={(amount) => add(food, amount)} onEdit={() => setWriting(food)} />)}
      </ul>
      <AppModal isOpen={writing !== null} onClose={() => setWriting(null)} title={editing ? tr('Change this food') : tr('New food')} maxWidth="max-w-md">{form}</AppModal>
    </div>
  );
};
