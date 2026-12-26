import React, { useEffect, useState } from 'react';
import { byWeight, kcalFor, usualAmount } from '@/domain/health/foods';
import type { Food } from '@/domain/health/types';
import { Button, IconButton } from '@/ui/Button';
import { Collapse } from '@/ui/Collapse';
import { IconPlus } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { Stepper } from '@/ui/Stepper';
import { tr } from '@/lib/i18n';

/**
 * A food of his, ready to go in: the plus adds what he usually eats of it, in one press; its name opens it to say how much.
 */
export const FoodRow: React.FC<{ food: Food; open: boolean; onOpen: () => void; onAdd: (amount: number) => void; onEdit: () => void }> = ({ food, open, onOpen, onAdd, onEdit }) => {
  const usual = usualAmount(food);
  const [amount, setAmount] = useState(String(usual));
  useEffect(() => { if (open) setAmount(String(usual)); }, [open, usual]);
  const value = Number(amount);
  const add = () => { if (value > 0) onAdd(value); };
  const measure = byWeight(food) ? tr('{n} g', { n: usual }) : tr('× {n}', { n: usual });

  // Open, it is one block: the food, how much of it, and one button that says what goes in.
  return (
    <li className={`rounded-box transition-colors ${open ? 'bg-ink/5' : ''}`}>
        <div className="flex items-center gap-2">
          <ListRow onClick={onOpen} aria-expanded={open} className={`min-w-0 flex-1 !py-2 !rounded-box ${open ? 'hover:!bg-transparent' : ''}`}>
            <span className="min-w-0 flex-1">
              <span dir="auto" className="block truncate text-[16px] text-ink text-start">{food.name}</span>
              <span className="block text-[14px] text-ink-mute">
                {measure} · {tr('{n} kcal', { n: kcalFor(food, usual) })}
              </span>
            </span>
          </ListRow>
          {!open && <IconButton aria-label={tr('Add {name}', { name: food.name })} onClick={() => onAdd(usual)} className="shrink-0"><IconPlus size={14} /></IconButton>}
        </div>
        <Collapse open={open}>
          <div className="flex flex-col gap-3 px-4 pb-4 pt-2">
            <Stepper value={amount} onChange={setAmount} onEnter={add} step={byWeight(food) ? 10 : 1} unit={byWeight(food) ? tr('g') : ''} label={tr(byWeight(food) ? 'Grams' : 'Servings')} autoFocus />
            <Button tone="ink" className="w-full" disabled={!(value > 0)} onClick={add}>{tr('Add — {n} kcal', { n: kcalFor(food, value > 0 ? value : 0).toLocaleString('en-US') })}</Button>
            <Button size="sm" tone="ghost" className="w-full" onClick={onEdit}>{tr('Change this food')}</Button>
          </div>
        </Collapse>
    </li>
  );
};
