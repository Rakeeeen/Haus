import React, { useState } from 'react';
import { kcalFor } from '@/domain/health/foods';
import type { Food } from '@/domain/health/types';
import { count } from '@/domain/health/words';
import { Button } from '@/ui/Button';
import { UnitField } from '@/ui/UnitField';
import { tr } from '@/lib/i18n';

/** A food counted by weight or by the piece: its calories, and for a new one how much was eaten. */
export const PlainFields: React.FC<{
  id?: string; title: string; food?: Food; byWeight: boolean; newId: () => string; onSave: (food: Food, amount: number | null) => void;
}> = ({ id, title, food, byWeight, newId, onSave }) => {
  const [kcal, setKcal] = useState(() => String((byWeight ? food?.kcal100 : food?.perServing) ?? ''));
  const [amount, setAmount] = useState(byWeight ? '100' : '1');
  const calories = Number(kcal);
  const ate = food ? null : Number(amount);
  const ready = title !== '' && calories > 0 && (ate === null || ate > 0);
  const made = (): Food => {
    const base = { id: id ?? newId(), name: title, ...(food?.last ? { last: food.last } : {}) };
    return byWeight ? { ...base, kcal100: calories } : { ...base, kcal100: null, perServing: calories };
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (ready) onSave(made(), ate);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className={`grid gap-3 ${food ? '' : 'grid-cols-2'}`}>
        <UnitField label={tr(byWeight ? 'Calories in 100 g' : 'Calories in one serving')} unit={tr('kcal')} value={kcal} onChange={setKcal} />
        {!food && <UnitField label={tr(byWeight ? 'Grams you ate' : 'How many you ate')} unit={byWeight ? tr('g') : ''} value={amount} onChange={setAmount} />}
      </div>
      <Button type="submit" tone="ink" className="w-full mt-2" disabled={!ready}>
        {!ready ? tr('Write its name and calories') : ate === null ? tr('Save Changes') : tr('Add — {n} kcal', { n: count(kcalFor(made(), ate)) })}
      </Button>
    </form>
  );
};
