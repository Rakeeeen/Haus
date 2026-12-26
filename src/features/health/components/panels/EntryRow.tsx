import React, { useState } from 'react';
import { amountOf, resized } from '@/domain/health/log';
import type { Entry } from '@/domain/health/types';
import { count } from '@/domain/health/words';
import { Button, IconButton } from '@/ui/Button';
import { Collapse, CollapseLine } from '@/ui/Collapse';
import { IconTrash2 } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { Stepper } from '@/ui/Stepper';
import { tr } from '@/lib/i18n';

const measure = (entry: Entry): string => {
  if (entry.grams !== null) return tr('{n} g', { n: entry.grams });
  if (entry.servings === 1) return tr('One piece');
  return entry.servings ? tr('{n} pieces', { n: entry.servings }) : tr('By the piece');
};

/** Something eaten: its name over how much of it, its calories at the end of the line. Pressed, it opens to change. */
export const EntryRow: React.FC<{ entry: Entry; onChange: (entry: Entry) => void; onRemove: (entry: Entry) => void }> = ({ entry, onChange, onRemove }) => {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const has = amountOf(entry) !== null;
  const toggle = () => { setAmount(String(amountOf(entry) ?? '')); setOpen((was) => !was); };
  const save = () => {
    if (Number(amount) > 0) onChange(resized(entry, Number(amount)));
    setOpen(false);
  };

  return (
    <CollapseLine className={`rounded-box transition-colors ${open ? 'bg-ink/5' : ''}`}>
      <ListRow onClick={toggle} aria-expanded={open} className={`!rounded-box !px-2 !py-3 !items-start ${open ? 'hover:!bg-transparent' : ''}`}>
        <span className="min-w-0 flex-1 flex flex-col gap-1 text-start">
          <span dir="auto" className="text-[16px] leading-snug text-ink text-start break-words">{entry.name}</span>
          <span className="text-[14px] leading-none text-ink-mute">{measure(entry)}</span>
        </span>
        <span className="shrink-0 font-mono-main text-[18px] font-black leading-snug text-ink">{count(entry.kcal)}</span>
      </ListRow>
      <Collapse open={open}>
        <div className="flex flex-col gap-3 px-2 pb-3">
          {has && <Stepper value={amount} onChange={setAmount} onEnter={save} step={entry.grams !== null ? 10 : 1} unit={entry.grams !== null ? tr('g') : ''} label={tr(entry.grams !== null ? 'Grams' : 'Servings')} autoFocus />}
          <div className="flex items-center justify-between gap-2">
            {has ? <Button size="sm" tone="ink" className="flex-1" onClick={save}>{tr('Save Changes')}</Button> : <span />}
            <IconButton tone="ghost" aria-label={tr('Remove {name}', { name: entry.name })} onClick={() => onRemove(entry)}><IconTrash2 size={16} /></IconButton>
          </div>
        </div>
      </Collapse>
    </CollapseLine>
  );
};
