import React from 'react';
import { IconPlus } from '@/ui/icons';
import { formatEGP } from '@/domain/finance/money';
import { goldSummary, rankBanks, rankBuckets, sumOf } from '@/domain/finance/insights';
import type { GoldPrices } from '@/domain/finance/insights';
import type { Debt, FinanceBanks, FinanceBuckets, GoldAsset, Subscription } from '@/domain/finance/types';
import { MaskedValue } from '@/ui/MaskedValue';
import { BANK_LABELS } from '@/domain/finance/banks';
import { BANK_VECTORS, BUCKET_VECTORS } from '@/features/finance/components/visuals';
import { FUTURE, bucketIds, bucketName, type BucketInfo } from '@/domain/finance/buckets';
import { EditButton } from '@/features/finance/components/lists';
import type { MoveDraft } from '@/features/finance/components/useMoveForm';
import { ActionButton } from '@/features/finance/components/ActionButton';
import { sectionLabel } from '@/features/finance/components/labels';
import { OverviewAside } from '@/features/finance/components/OverviewAside';
import { Pressable } from '@/ui/Pressable';
import { tr, trStored } from '@/lib/i18n';

export type FinanceTab = 'overview' | 'sms' | 'gold' | 'subscriptions' | 'debts' | 'logs';

/** A cell of the buckets' card. */
const TILE = 'bg-paper-dark px-6 py-7 flex flex-col';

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
        <div key={`fill-${i}`} aria-hidden className={`bg-paper-dark ${i < phone ? '' : 'hidden'} ${i < wide ? 'md:block' : 'md:hidden'}`} /> // audit-disable-line index-key — a blank cell is nothing but its place
      ))}
    </>
  );
};

/**
 * The first screen, kept calm: the total and what you do to it (withdraw, deposit),
 * the banks, the buckets — and in the margin what's coming up and what you owe.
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
  onAssign: () => void;
  onOpenTab: (tab: FinanceTab) => void;
  /** Opens the form that adds to / takes from / sets Thndr's share of Future. */
  onEditThndr: () => void;
  /** Opens the bucket form: a bucket to rename or remove, or null for a new one. */
  onEditBucket: (bucket: BucketInfo | null) => void;
}> = ({ banks, buckets, bucketList, onEditBucket, gold, goldPrices, thndrValue, subscriptions, debts, privacyMode, free, onMove, onAssign, onOpenTab, onEditThndr }) => {
  const goldValue = goldSummary(gold, goldPrices).value;
  const banksRanked = rankBanks(banks);
  const bucketsRanked = rankBuckets(buckets, bucketIds(bucketList), goldValue + thndrValue);
  const masked = (value: React.ReactNode, className = '', align?: 'start' | 'end') => (
    <MaskedValue disabled={!privacyMode} className={className} align={align}>{value}</MaskedValue>
  );

  return (
    // Two columns that each keep their own heights: sharing rows stretched the total to the height of what's coming up.
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-16 gap-y-12 items-start">
      <div className="lg:col-span-2 flex flex-col gap-8 min-w-0">

        {/* The total, and what you do to it */}
        <section className="card !px-5 sm:!px-8 !py-6 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-8">
          <div>
            <p className={`${sectionLabel} mb-3`}>{tr('Total in banks')}</p>
            {masked(formatEGP(sumOf(banks)), 'font-mono-main text-4xl md:text-5xl font-black tracking-tight')}
          </div>
          <div className="spring-group flex flex-wrap items-center gap-2 shrink-0">
            <ActionButton tone="solid" onClick={() => onMove({ type: 'deposit', bank: null })}>{tr('Money in / out')}</ActionButton>
          </div>
        </section>

        {/* Banks — one card, a row each; a row is a shortcut to move money in that bank */}
        <section>
          <p className={`${sectionLabel} mb-4`}>{tr('Banks')}</p>
          <div className="card overflow-hidden !p-0">
            {banksRanked.map(({ key, balance }, i) => {
              const Vector = BANK_VECTORS[key];
              return (
                <Pressable
                  key={key}
                  onClick={() => onMove({ type: 'deposit', bank: key })}
                  data-tip={tr('Move money in {bank}', { bank: trStored(BANK_LABELS[key]) })}
                  className={`w-full group flex items-center gap-5 px-5 sm:px-8 py-6 transition-colors hover:bg-ink/5 ${i > 0 ? `border-t border-ink/12` : ''}`}
                >
                  <div className="shrink-0 text-ink-mute group-hover:text-ink transition-colors duration-500"><Vector balance={balance} /></div>
                  <p className="flex-1 font-sans-main text-[12px] font-black uppercase tracking-widest text-ink-mute">{trStored(BANK_LABELS[key])}</p>
                  {masked(formatEGP(balance), 'font-mono-main text-2xl font-black tracking-tight', 'end')}
                </Pressable>
              );
            })}
          </div>
        </section>

        {/* Buckets — how the same money is split. One card, hairlines between */}
        <section>
          <p className={`${sectionLabel} mb-4`}>{tr('Buckets')}</p>
          <div className="card overflow-hidden !p-0">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-ink/12">
              {bucketsRanked.map(({ key, balance }) => {
                const bucket = bucketList.find((b) => b.id === key)!;
                const Vector = BUCKET_VECTORS[bucket.icon];
                return (
                  <div key={key} className={`${TILE} relative gap-4 group`}>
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
                          <Pressable
                            onClick={onEditThndr}
                            data-tip={tr('Change Thndr')}
                            className="w-full flex justify-between gap-3 hover:text-ink transition-colors"
                          >
                            <span>{tr('Thndr')}</span>{masked(formatEGP(Math.round(thndrValue)), '', 'end')}
                          </Pressable>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              <Pressable onClick={() => onEditBucket(null)} className={`${TILE} push justify-center items-center gap-2 text-ink-mute hover:text-ink transition-colors`}>
                <IconPlus size={20} />
                <span className="font-sans-main text-[14px] font-bold">{tr('New bucket')}</span>
              </Pressable>
              <GridFill count={bucketsRanked.length + 1} />
            </div>
            {/* Only a shortfall is worth a line here: free money is yours, kept in a bank on purpose. */}
            {free <= -1 && (
              <div className="flex items-center justify-between gap-4 px-5 sm:px-8 py-5 border-t border-ink/12">
                <p className="font-mono-main text-[12px] text-rust">{tr('The buckets hold more than the banks do')}</p>
                <div className="flex items-center gap-4">
                  {masked(formatEGP(Math.abs(free)), 'font-mono-main text-sm font-black', 'end')}
                  <ActionButton onClick={onAssign}>{tr('Sort out')}</ActionButton>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      <OverviewAside subscriptions={subscriptions} debts={debts} masked={masked} onOpenTab={onOpenTab} />
    </div>
  );
};
