import React from 'react';
import { IconChevronRight as ChevronRight, IconPlus } from '@/ui/icons';
import { formatEGP } from '@/domain/finance/money';
import { countdownLabel, goldSummary, rankBanks, rankBuckets, sumOf, upcomingRenewals } from '@/domain/finance/insights';
import type { GoldPrices } from '@/domain/finance/insights';
import type { Debt, FinanceBanks, FinanceBuckets, GoldAsset, Subscription } from '@/domain/finance/types';
import { BANK_LABELS, BANK_VECTORS, BUCKET_VECTORS, MaskedValue } from '@/features/finance/components/visuals';
import { FUTURE, bucketIds, bucketName, type BucketInfo } from '@/domain/finance/buckets';
import { EditButton } from '@/features/finance/components/lists';
import type { MoveDraft } from '@/features/finance/components/useMoveForm';
import { ActionButton } from '@/features/finance/components/ActionButton';
import { sectionLabel } from '@/features/finance/components/labels';
import { tr, trStored } from '@/lib/i18n';

export type FinanceTab = 'overview' | 'sms' | 'gold' | 'subscriptions' | 'debts' | 'logs';

/**
 * Blank cells after the last bucket, so the grid's hairline background never shows as a grey block in an unfilled row: two
 * columns on a phone, four from md up. `count` is the cells already in the grid.
 */
const GridFill: React.FC<{ count: number }> = ({ count }) => {
  const phone = (2 - (count % 2)) % 2;
  const wide = (4 - (count % 4)) % 4;
  return (
    <>
      {Array.from({ length: Math.max(phone, wide) }, (_, i) => (
        <div key={`fill-${i}`} aria-hidden className={`bg-paper-dark ${i < phone ? '' : 'hidden'} ${i < wide ? 'md:block' : 'md:hidden'}`} />
      ))}
    </>
  );
};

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

/**
 * The first screen, kept calm: the total and what you do to it (withdraw, deposit, split an
 * income), the banks, the buckets — and in the margin what's coming up and what you owe.
 * Everything else lives in its tab.
 */
export const OverviewTab: React.FC<{
  banks: FinanceBanks;
  buckets: FinanceBuckets;
  /** The buckets there are, in their order. */
  bucketList: BucketInfo[];
  gold: GoldAsset[];
  goldPrices: GoldPrices | null;
  /** What Thndr holds (0 when nothing yet). */
  thndrValue: number;
  subscriptions: Subscription[];
  debts: Debt[];
  privacyMode: boolean;
  /** Banks total minus buckets total: your free money; negative when the buckets claim more than the banks hold. */
  free: number;
  onMove: (draft: MoveDraft) => void;
  onSplit: (mode: 'income' | 'assign') => void;
  onOpenTab: (tab: FinanceTab) => void;
  /** Opens the form that adds to / takes from / sets Thndr's share of Future. */
  onEditThndr: () => void;
  /** Opens the bucket form: a bucket to rename or remove, or null for a new one. */
  onEditBucket: (bucket: BucketInfo | null) => void;
}> = ({ banks, buckets, bucketList, onEditBucket, gold, goldPrices, thndrValue, subscriptions, debts, privacyMode, free, onMove, onSplit, onOpenTab, onEditThndr }) => {
  const goldValue = goldSummary(gold, goldPrices).value;
  const banksRanked = rankBanks(banks);
  const bucketsRanked = rankBuckets(buckets, bucketIds(bucketList), goldValue + thndrValue);
  const upNext = upcomingRenewals(subscriptions, new Date(), 3);
  const iOwe = debts.filter((d) => d.type === 'owed_by_me').sort((a, b) => b.amount - a.amount);
  const masked = (value: React.ReactNode, className = '', align?: 'start' | 'end') => (
    <MaskedValue disabled={!privacyMode} className={className} align={align}>{value}</MaskedValue>
  );

  return (
    // Rows line up across the two columns: the total ↔ what's coming up, the banks ↔ what you owe.
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-16 gap-y-12">

      {/* The total, and what you do to it */}
      <section className="order-1 lg:col-start-1 lg:row-start-1 lg:col-span-2 card px-5 sm:px-8 py-10 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-8">
        <div>
          <p className={`${sectionLabel} mb-3`}>{tr('Total in banks')}</p>
          {masked(formatEGP(sumOf(banks)), 'font-mono-main text-4xl md:text-5xl font-black tracking-tight')}
        </div>
        <div className="spring-group flex flex-wrap items-center gap-2 shrink-0">
          <ActionButton onClick={() => onMove({ type: 'deposit', bank: null })}>{tr('Money in / out')}</ActionButton>
          <ActionButton tone="solid" onClick={() => onSplit('income')}>{tr('Split income')}</ActionButton>
        </div>
      </section>

      {/* Banks — one card, a row each; a row is a shortcut to move money in that bank */}
      <section className="order-2 lg:col-start-1 lg:row-start-2 lg:col-span-2">
        <p className={`${sectionLabel} mb-4`}>{tr('Banks')}</p>
        <div className="card overflow-hidden !p-0">
          {banksRanked.map(({ key, balance }, i) => {
            const Vector = BANK_VECTORS[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => onMove({ type: 'deposit', bank: key })}
                data-tip={tr('Move money in {bank}', { bank: trStored(BANK_LABELS[key]) })}
                className={`w-full text-start cursor-pointer group flex items-center gap-5 px-5 sm:px-8 py-6 transition-colors hover:bg-ink/5 ${i > 0 ? `border-t border-ink/12` : ''}`}
              >
                <div className="shrink-0 text-ink-mute group-hover:text-ink transition-colors duration-500"><Vector balance={balance} /></div>
                <p className="flex-1 font-sans-main text-[12px] font-black uppercase tracking-widest text-ink-mute">{trStored(BANK_LABELS[key])}</p>
                {masked(formatEGP(balance), 'font-mono-main text-2xl font-black tracking-tight', 'end')}
              </button>
            );
          })}
        </div>
      </section>

      {/* Buckets — how the same money is split. One card, hairlines between */}
      <section className="order-3 lg:col-start-1 lg:row-start-3 lg:col-span-2">
        <p className={`${sectionLabel} mb-4`}>{tr('Buckets')}</p>
        <div className="card overflow-hidden !p-0">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-ink/12">
            {bucketsRanked.map(({ key, balance }) => {
              const bucket = bucketList.find((b) => b.id === key)!;
              const Vector = BUCKET_VECTORS[bucket.icon];
              return (
                <div key={key} className="relative bg-paper-dark px-6 py-7 flex flex-col gap-4 group">
                  <div className="absolute top-3 end-3 show-on-hover">
                    <EditButton onClick={() => onEditBucket(bucket)} />
                  </div>
                  <div className="text-ink-mute group-hover:text-ink transition-colors duration-500"><Vector balance={balance} /></div>
                  <div>
                    <p className="font-sans-main text-[12px] font-black uppercase tracking-widest text-ink-mute">{bucketName(bucket)}</p>
                    {masked(formatEGP(key === FUTURE ? Math.round(balance) : balance), 'font-mono-main text-lg font-black tracking-tight block mt-1.5')}
                    {key === FUTURE && (
                      <div className="font-mono-main text-[10px] mt-3 space-y-1 text-ink-mute">
                        <p className="flex justify-between gap-3"><span>{tr('Cash')}</span>{masked(formatEGP(buckets[FUTURE] || 0), '', 'end')}</p>
                        <p className="flex justify-between gap-3"><span>{tr('Gold')}</span>{masked(formatEGP(Math.round(goldValue)), '', 'end')}</p>
                        <button
                          type="button"
                          onClick={onEditThndr}
                          data-tip={tr('Change Thndr')}
                          className="w-full flex justify-between gap-3 cursor-pointer text-start hover:text-ink transition-colors"
                        >
                          <span>{tr('Thndr')}</span>{masked(formatEGP(Math.round(thndrValue)), '', 'end')}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <button
              type="button"
              onClick={() => onEditBucket(null)}
              className="push bg-paper-dark px-6 py-7 flex flex-col justify-center items-center gap-2 cursor-pointer text-ink-mute hover:text-ink transition-colors"
            >
              <IconPlus size={20} />
              <span className="font-sans-main text-[14px] font-bold">{tr('New bucket')}</span>
            </button>
            <GridFill count={bucketsRanked.length + 1} />
          </div>
          {/* Only a shortfall is worth a line here: free money is yours, kept in a bank on purpose. */}
          {free <= -1 && (
            <div className="flex items-center justify-between gap-4 px-5 sm:px-8 py-5 border-t border-ink/12">
              <p className="font-mono-main text-[12px] text-rust">{tr('The buckets hold more than the banks do')}</p>
              <div className="flex items-center gap-4">
                {masked(formatEGP(Math.abs(free)), 'font-mono-main text-sm font-black', 'end')}
                <ActionButton onClick={() => onSplit('assign')}>{tr('Sort out')}</ActionButton>
              </div>
            </div>
          )}
        </div>
      </section>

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
    </div>
  );
};
