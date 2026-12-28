import React from 'react';
import type { Action } from '@/domain/health/coach/plan';
import { actionTitle } from '@/features/health/components/coach/words';
import { tr } from '@/lib/i18n';

/** What was asked of him yesterday, and whether his figures say he did it. */
export const Yesterday: React.FC<{ items: { action: Action; kept: boolean }[] }> = ({ items }) => (items.length === 0 ? null : (
  <section className="flex flex-col gap-3 px-4">
    <h3 className="text-[14px] font-bold text-ink-mute">{tr('Yesterday: {n} of {m} done', { n: items.filter((item) => item.kept).length, m: items.length })}</h3>
    <ul className="flex flex-wrap gap-2">
      {items.map(({ action, kept }) => (
        <li key={action.kind} className={`rounded-full border px-4 py-1 text-[14px] ${kept ? 'border-sepia-mark/50 text-sepia-mark font-bold' : 'border-ink/15 text-ink-mute line-through'}`}>
          {actionTitle(action)}
        </li>
      ))}
    </ul>
  </section>
));
