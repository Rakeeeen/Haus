import React, { useState } from 'react';
import type { Food } from '@/domain/health/types';
import { PlainFields } from '@/features/health/components/panels/PlainFields';
import { RecipeFields } from '@/features/health/components/panels/RecipeFields';
import { Button } from '@/ui/Button';
import { TextInput } from '@/ui/Form';
import { Segmented } from '@/ui/Segmented';
import { tr } from '@/lib/i18n';

type Counted = 'weight' | 'serving' | 'recipe';

const kindOf = (food?: Food): Counted => (!food ? 'weight' : food.parts ? 'recipe' : food.kcal100 === null ? 'serving' : 'weight');

/**
 * A food of his being written: a new one (and how much of it was eaten, so it goes in at once), or one he has, being put
 * right. Its name and how it is counted here; the figures below belong to that way of counting.
 */
export const FoodForm: React.FC<{
  name: string; food?: Food; foods: Food[]; newId: () => string;
  /** `amount` is what was eaten of a new food; null when one he has is only being changed. */
  onSave: (food: Food, amount: number | null) => void; onRemove?: (food: Food) => void; onBack?: () => void;
}> = ({ name, food, foods, newId, onSave, onRemove, onBack }) => {
  const [title, setTitle] = useState(food?.name ?? name);
  const [counted, setCounted] = useState<Counted>(() => kindOf(food));
  const fields = { id: food?.id, title: title.trim(), food, newId, onSave };

  return (
    <div className="flex flex-col gap-4">
      <TextInput font="sans" dir="auto" autoFocus={!food} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={tr(counted === 'recipe' ? 'What is the dish called?' : 'What did you eat?')} aria-label={tr('Name')} />
      <Segmented options={[{ value: 'weight' as Counted, label: tr('By weight') }, { value: 'serving' as Counted, label: tr('By serving') }, { value: 'recipe' as Counted, label: tr('Recipe') }]} value={counted} onChange={setCounted} />
      {counted === 'recipe' ? <RecipeFields {...fields} foods={foods} /> : <PlainFields key={counted} {...fields} byWeight={counted === 'weight'} />}
      {food && onRemove && <Button tone="danger" className="w-full" onClick={() => onRemove(food)}>{tr('Remove from your foods')}</Button>}
      {onBack && <Button tone="ghost" className="w-full" onClick={onBack}>{tr('Back to your foods')}</Button>}
    </div>
  );
};
