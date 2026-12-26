import React, { useState } from 'react';
import { kcalFor } from '@/domain/health/foods';
import type { Food } from '@/domain/health/types';
import { UnitField } from '@/ui/UnitField';
import { count } from '@/domain/health/words';
import { Button } from '@/ui/Button';
import { TextInput } from '@/ui/Form';
import { Segmented } from '@/ui/Segmented';
import { tr } from '@/lib/i18n';

type Counted = 'weight' | 'serving';

/**
 * A food Haus doesn't have yet, written in the order it is thought of: what it is, how it is counted, its calories and how
 * much of it was eaten; then what that comes to, on the one button that keeps it and adds it.
 */
export const NewFoodForm: React.FC<{ name: string; newId: () => string; onSave: (food: Food, amount: number) => void; onBack?: () => void }> = ({ name, newId, onSave, onBack }) => {
  const [title, setTitle] = useState(name);
  const [counted, setCounted] = useState<Counted>('weight');
  const [kcal, setKcal] = useState('');
  const [amount, setAmount] = useState('100');
  const calories = Number(kcal);
  const ate = Number(amount);
  const ready = title.trim() !== '' && calories > 0 && ate > 0;
  const byWeight = counted === 'weight';
  const food = (): Food => {
    const base = { id: newId(), name: title.trim() };
    return byWeight ? { ...base, kcal100: calories } : { ...base, kcal100: null, perServing: calories };
  };
  const total = ready ? kcalFor(byWeight ? { id: '', name: '', kcal100: calories } : { id: '', name: '', kcal100: null, perServing: calories }, ate) : 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (ready) onSave(food(), ate);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <TextInput font="sans" dir="auto" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder={tr('What did you eat?')} aria-label={tr('Name')} />
      <Segmented options={[{ value: 'weight' as Counted, label: tr('By weight') }, { value: 'serving' as Counted, label: tr('By serving') }]} value={counted}
        onChange={(next) => { setCounted(next); setAmount(next === 'weight' ? '100' : '1'); }} />
      <div className="grid grid-cols-2 gap-3">
        <UnitField label={tr(byWeight ? 'Calories in 100 g' : 'Calories in one serving')} unit={tr('kcal')} value={kcal} onChange={setKcal} />
        <UnitField label={tr(byWeight ? 'Grams you ate' : 'How many you ate')} unit={byWeight ? tr('g') : ''} value={amount} onChange={setAmount} />
      </div>
      <Button type="submit" tone="ink" className="w-full mt-2" disabled={!ready}>
        {ready ? tr('Add — {n} kcal', { n: count(total) }) : tr('Write its name and calories')}
      </Button>
      {onBack && <Button tone="ghost" className="w-full" onClick={onBack}>{tr('Back to your foods')}</Button>}
    </form>
  );
};
