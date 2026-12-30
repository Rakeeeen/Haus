import React, { useState } from 'react';
import { FilterSelect } from '@/ui/FilterSelect';
import { formatEGP } from '@/domain/finance/money';
import { removeById, upsertById } from '@/domain/finance/collections';
import { SalaryModal } from '@/features/finance/components/SalaryModal';
import { shareAfterSubscriptions, subMatchesFilter, type SubFilter } from '@/domain/finance/subscriptions';
import { upcomingRenewals } from '@/domain/finance/insights';
import type { Subscription } from '@/domain/finance/types';
import { MaskedValue } from '@/ui/MaskedValue';
import { EmptyState } from '@/features/finance/components/lists';
import { ActionButton } from '@/features/finance/components/ActionButton';
import { captionLabel } from '@/features/finance/components/labels';
import { SubscriptionCard } from '@/features/finance/components/SubscriptionCard';
import { SubscriptionModal } from '@/features/finance/components/SubscriptionModal';
import { tr } from '@/lib/i18n';
import { Pressable } from '@/ui/Pressable';

const SUB_FILTERS: Array<{ value: SubFilter; label: string }> = [
  { value: 'day', label: tr('Due today') },
  { value: 'month', label: tr('Monthly') },
  { value: 'year', label: tr('Yearly') },
];

export const SubscriptionsTab: React.FC<{
  subscriptions: Subscription[];
  /** Hamed's monthly salary, and how to change it (the share card opens SalaryModal). */
  salary: number;
  setSalary: (salary: number) => Promise<void> | void;
  setSubscriptions: (next: Subscription[]) => Promise<void>;
  privacyMode: boolean;
}> = ({ subscriptions, setSubscriptions, salary, setSalary, privacyMode }) => {
  const [salaryOpen, setSalaryOpen] = useState(false);
  // Land on "day" if anything renews today, otherwise "month".
  const [filter, setFilter] = useState<SubFilter>(() =>
    subscriptions.some((sub) => subMatchesFilter(sub, 'day')) ? 'day' : 'month',
  );
  const [modal, setModal] = useState<{ open: boolean; sub: Subscription | null }>({ open: false, sub: null });
  const now = new Date();

  const inWindow = subscriptions.filter((sub) => subMatchesFilter(sub, filter, now));
  const rows = upcomingRenewals(inWindow, now);
  const total = inWindow.reduce((s, sub) => s + sub.cost, 0);
  const totalLabel = filter === 'day' ? tr("Today's due") : filter === 'month' ? tr('Monthly') : tr('Yearly');
  const countLabel = filter === 'day'
    ? tr('{n} due today', { n: inWindow.length })
    : tr(filter === 'month' ? '{n} monthly of {all}' : '{n} yearly of {all}', { n: inWindow.length, all: subscriptions.length });

  const share = shareAfterSubscriptions(salary, subscriptions);

  const save = (sub: Subscription) => setSubscriptions(upsertById(subscriptions, sub));

  return (
    <div className="space-y-6">
      {subscriptions.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="card p-6 flex items-baseline justify-between">
            <div>
              <p className={`${captionLabel} mb-1`}>{totalLabel}</p>
              <p className="font-mono-main text-3xl font-black">
                <MaskedValue disabled={!privacyMode}>{formatEGP(total)}</MaskedValue>
              </p>
            </div>
            <p className="font-mono-main text-xs text-ink-mute">{countLabel}</p>
          </div>

          <div className="card p-6 flex items-baseline justify-between">
            <div>
              <p className={`${captionLabel} mb-1`}>{tr('Hamed\'s Share')}</p>
              <p className="font-mono-main text-3xl font-black" style={share < 0 ? { color: 'var(--rust)' } : undefined}>
                <MaskedValue disabled={!privacyMode}>{formatEGP(share)}</MaskedValue>
              </p>
            </div>
            <p className="font-mono-main text-xs text-ink-mute">
              <Pressable
                type="button" onClick={() => setSalaryOpen(true)} data-tip={tr('Change the salary')}
                className="cursor-pointer hover:text-ink transition-colors"
              >
                {formatEGP(salary)}
              </Pressable>{' '}
              {tr('− Payit / mo')}
            </p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <FilterSelect label={tr('Showing')} value={filter} onChange={setFilter} options={SUB_FILTERS} />
        <ActionButton onClick={() => setModal({ open: true, sub: null })}>{tr('Add')}</ActionButton>
      </div>

      {subscriptions.length === 0 ? (
        <EmptyState>{tr('No Payit added yet.')}</EmptyState>
      ) : rows.length === 0 ? (
        <EmptyState>{filter === 'day' ? tr('Nothing renews today.') : tr(filter === 'month' ? 'No monthly Payit.' : 'No yearly Payit.')}</EmptyState>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          {rows.map((row) => (
            <SubscriptionCard
              key={row.sub.id}
              {...row}
              onEdit={() => setModal({ open: true, sub: row.sub })}
              onRemove={() => setSubscriptions(removeById(subscriptions, row.sub.id))}
            />
          ))}
        </div>
      )}

      <SubscriptionModal isOpen={modal.open} onClose={() => setModal((m) => ({ ...m, open: false }))} initial={modal.sub} onSave={save} />
      <SalaryModal isOpen={salaryOpen} onClose={() => setSalaryOpen(false)} current={salary} onConfirm={setSalary} />
    </div>
  );
};
