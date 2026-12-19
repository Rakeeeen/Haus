import React from 'react';
import { to12Hour } from '@/domain/clock';
import { countdownLabel } from '@/domain/finance/insights';
import { formatEGP } from '@/domain/finance/money';
import type { Subscription } from '@/domain/finance/types';
import { MONTHS, cycleName } from '@/features/finance/components/cycles';
import { RowActions } from '@/features/finance/components/lists';
import { tr, trStored } from '@/lib/i18n';

/** One plan: what it is and when it renews on one side, what it costs on the other. */
export const SubscriptionCard: React.FC<{ sub: Subscription; daysLeft: number; next: Date; onEdit: () => void; onRemove: () => void }> = ({ sub, daysLeft, next, onEdit, onRemove }) => {
  const interval = sub.intervalMonths ?? 1;
  const soon = daysLeft <= 5;
  return (
    <div className="card flex items-center justify-between group relative bg-paper-dark px-7 py-5">
      <RowActions onEdit={onEdit} onRemove={onRemove} />
      <div>
        <p className="font-sans-main font-black text-ink text-base">{sub.name}</p>
        <p className="font-mono-main text-ink-mute mt-1 text-[12px]">
          {trStored(sub.bank)} · {interval > 1 ? `${sub.renewalDay} ${MONTHS[next.getMonth()]}` : tr('Day {n}', { n: sub.renewalDay })}{sub.reminderTime ? ` · ${to12Hour(sub.reminderTime)}` : ''} · {cycleName(interval)}
        </p>
        <p className="font-mono-main font-bold mt-1 text-[12px]" style={{ color: soon ? 'var(--rust)' : 'var(--ink)', opacity: soon ? 1 : 0.35 }}>{countdownLabel(daysLeft)}</p>
      </div>
      <div className="text-end pe-8">
        <p className="font-mono-main font-black text-xl">{formatEGP(sub.cost)}</p>
        {interval > 1 && <p className="font-mono-main text-ink-mute mt-0.5 text-[10px]">≈ {formatEGP(Math.round(sub.cost / interval))} {tr('/mo')}</p>}
      </div>
    </div>
  );
};
