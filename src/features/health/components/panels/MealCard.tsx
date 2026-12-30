import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AutoHeight } from '@/ui/AutoHeight';
import { kcalOf } from '@/domain/health/log';
import type { Entry, Meal } from '@/domain/health/types';
import { EntryRow } from '@/features/health/components/panels/EntryRow';
import { count } from '@/domain/health/words';
import { MEAL_INK } from '@/features/health/mealInk';
import { mealName } from '@/features/health/mealName';
import { Button } from '@/ui/Button';
import { IconPlus } from '@/ui/icons';
import { tr } from '@/lib/i18n';

/** One meal in a card of its own: its name and total over what was eaten, and adding at its foot. */
export const MealCard: React.FC<{
  /** The day shown: its lines are swapped together when it changes, and the card eases to its new height. */
  day: string;
  meal: Meal; items: Entry[]; canCopy: boolean;
  /** What this meal usually is, offered while nothing is written. */
  usual: Entry[];
  onAdd: () => void; onCopy: () => void; onUsual: () => void; onChange: (entry: Entry) => void; onRemove: (entry: Entry) => void;
}> = ({ day, meal, items, canCopy, usual, onAdd, onCopy, onUsual, onChange, onRemove }) => (
  <section className="card !p-4 flex flex-col gap-3">
    <header className="flex items-center gap-2 px-2 pb-3 border-b border-ink/10">
      <span aria-hidden className="w-3 h-3 rounded-full shrink-0" style={{ background: MEAL_INK[meal] }} />
      <h3 className="text-[20px] font-bold leading-none flex-1">{mealName(meal)}</h3>
      {items.length > 0 && <span className="font-mono-main text-2xl font-black leading-none numeral-box">{count(kcalOf(items))}</span>}
    </header>
    <AutoHeight when={day}>
      <motion.div key={day} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25, ease: 'easeOut' }} className="flex flex-col gap-3">
        <ul className="flex flex-col divide-y divide-ink/10">
          <AnimatePresence initial={false}>
            {items.map((entry) => <EntryRow key={entry.id} entry={entry} onChange={onChange} onRemove={onRemove} />)}
          </AnimatePresence>
        </ul>
        {items.length === 0 && <p className="px-2 py-3 text-[14px] text-ink-mute">{tr('Nothing here yet')}</p>}
      </motion.div>
    </AutoHeight>
    <div className="mt-auto flex flex-col gap-2">
      {items.length === 0 && usual.length > 0 && <Button size="sm" tone="ghost" onClick={onUsual} data-tip={usual.map((entry) => entry.name).join(tr(', '))}>{tr('Your usual — {n} kcal', { n: count(kcalOf(usual)) })}</Button>}
      {items.length === 0 && canCopy && <Button size="sm" tone="ghost" onClick={onCopy}>{tr('Same as the day before')}</Button>}
      <Button size="sm" tone="outline" className="w-full" onClick={onAdd} aria-label={tr('Add to {meal}', { meal: mealName(meal) })}><IconPlus size={12} />{tr('Add food')}</Button>
    </div>
  </section>
);
