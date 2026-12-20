import React from 'react';
import { formatEGP } from '@/domain/finance/money';
import { SumInput } from '@/features/finance/components/forms';
import { tr } from '@/lib/i18n';

/**
 * How much each picked wallet takes of a message's amount. A box left empty shows its equal part of what the typed ones
 * leave; what none of them takes stays free.
 */
export const SmsShares: React.FC<{
  wallets: ReadonlyArray<{ id: string; name: string }>;
  shares: Record<string, number>;
  typed: Record<string, string>;
  left: number;
  onType: (id: string, text: string) => void;
}> = ({ wallets, shares, typed, left, onType }) => (
  <div className="flex flex-col gap-2 pt-3">
    {wallets.map(({ id, name }) => (
      <label key={id} className="flex items-start justify-between gap-3">
        <span className="min-w-0 truncate pt-2 font-sans-main text-[14px] leading-6 font-semibold">{name}</span>
        <SumInput placeholder={String(shares[id])} value={typed[id] ?? ''} onChange={(e) => onType(id, e.target.value)} className="!w-32 !py-2 !text-[14px] text-end" />
      </label>
    ))}
    {left > 0 && <p className="font-sans-main text-[14px] text-ink-mute">{tr('Stays free')} {formatEGP(left)}</p>}
  </div>
);
