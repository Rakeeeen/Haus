import React from 'react';
import { countdownLabel, upcomingRenewals } from '@/domain/finance/insights';
import { formatEGP } from '@/domain/finance/money';
import type { Debt, Subscription } from '@/domain/finance/types';
import { sectionLabel } from '@/features/finance/components/labels';
import type { FinanceTab } from '@/features/finance/components/OverviewTab';
import { IconChevronRight as ChevronRight } from '@/ui/icons';
import { tr, trStored } from '@/lib/i18n';

/** A quiet summary in the side column that opens its tab. */
const Glance: React.FC<{ title: string; to: FinanceTab; onOpen: (tab: FinanceTab) => void; children: React.ReactNode }> = ({ title, to, onOpen, children }) => (
  <button type="button" onClick={() => onOpen(to)} className="w-full text-start cursor-pointer group block">
    <div className="flex items-center justify-between mb-4">
      <span className={sectionLabel}>{title}</span>
      <span className="text-ink-mute group-hover:text-ink transition-colors"><ChevronRight size={14} className="rtl:-scale-x-100" /></span>
    </div>
    {children}
  </button>
);


/** The overview's margin: what's coming up, and what you owe. */
export const OverviewAside: React.FC<{
  subscriptions: Subscription[];
  debts: Debt[];
  /** A sum, hidden while the page is private. */
  masked: (value: React.ReactNode, className?: string, align?: 'start' | 'end') => React.ReactNode;
  onOpenTab: (tab: FinanceTab) => void;
}> = ({ subscriptions, debts, masked, onOpenTab }) => {
  const upNext = upcomingRenewals(subscriptions, new Date(), 3);
  const iOwe = debts.filter((d) => d.type === 'owed_by_me').sort((a, b) => b.amount - a.amount);
  return (
    <>
      {/* In the margin: what's coming up, and what you owe */}
      <div className="order-4 lg:col-start-3 lg:row-start-1">
        <Glance title={tr('Up next')} to="subscriptions" onOpen={onOpenTab}>
          {upNext.length === 0 ? (
            <p className="font-mono-main text-xs text-ink-mute">{tr('No Payit yet.')}</p>
          ) : (
            <ul className="space-y-5">
              {upNext.map(({ sub, daysLeft }) => (
                <li key={sub.id} className="flex items-baseline justify-between gap-3">
                  <div className="min-w-0">
                    <p dir="auto" className="font-sans-main text-sm font-black truncate text-start">{sub.name}</p>
                    <p className="font-mono-main text-[10px] font-bold mt-0.5" style={{ color: daysLeft <= 5 ? 'var(--rust)' : 'var(--ink)', opacity: daysLeft <= 5 ? 1 : 0.35 }}>
                      {countdownLabel(daysLeft)}
                    </p>
                  </div>
                  <span className="font-mono-main text-sm font-black shrink-0">{formatEGP(sub.cost)}</span>
                </li>
              ))}
            </ul>
          )}
        </Glance>
      </div>

      {iOwe.length > 0 && (
        <div className="order-5 lg:col-start-3 lg:row-start-2">
          <Glance title={tr('I owe')} to="debts" onOpen={onOpenTab}>
            <ul className="space-y-5">
              {iOwe.slice(0, 3).map((debt) => (
                <li key={debt.id} className="flex items-baseline justify-between gap-3">
                  <p dir="auto" className="font-sans-main text-sm font-black truncate text-start">{trStored(debt.personName)}</p>
                  {masked(formatEGP(debt.amount), 'font-mono-main text-sm font-black shrink-0', 'end')}
                </li>
              ))}
            </ul>
            {iOwe.length > 3 && (
              <p className="font-mono-main text-[10px] mt-4 text-ink-mute">+{iOwe.length - 3} {tr('more')}</p>
            )}
          </Glance>
        </div>
      )}
    </>
  );
};
