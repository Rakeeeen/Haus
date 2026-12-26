import React from 'react';
import { partKcal } from '@/domain/health/recipe';
import type { Ingredient } from '@/domain/health/types';
import { count } from '@/domain/health/words';
import { IconButton } from '@/ui/Button';
import { NumberInput } from '@/ui/Form';
import { IconTrash2 } from '@/ui/icons';
import { tr } from '@/lib/i18n';

/** One thing in the pot: its name and what it comes to, and how many grams of it. */
export const IngredientRow: React.FC<{ part: Ingredient; onGrams: (grams: number) => void; onRemove: () => void }> = ({ part, onGrams, onRemove }) => (
  <li className="flex items-center gap-2 py-2">
    <span className="min-w-0 flex-1 flex flex-col">
      <span dir="auto" className="truncate text-[16px] text-ink text-start">{part.name}</span>
      <span className="text-[14px] text-ink-mute">{tr('{n} kcal', { n: count(partKcal(part)) })}</span>
    </span>
    <NumberInput className="!w-24 shrink-0 text-center" value={part.grams ? String(part.grams) : ''} aria-label={tr('Grams of {name}', { name: part.name })}
      onChange={(e) => onGrams(Number(e.target.value) || 0)} />
    <span className="text-[14px] text-ink-mute">{tr('g')}</span>
    <IconButton aria-label={tr('Remove {name}', { name: part.name })} onClick={onRemove}><IconTrash2 size={14} /></IconButton>
  </li>
);
