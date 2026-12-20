import React from 'react';
import { TAWARRU, bucketName, type BucketInfo } from '@/domain/finance/buckets';
import type { MoneyMove } from '@/domain/finance/moves';
import { ChoiceGrid } from '@/features/finance/components/forms';
import { SmsShares } from '@/features/finance/components/SmsShares';
import { useMediaQuery } from '@/ui/useElementHeight';
import { tr } from '@/lib/i18n';

/**
 * Where a message's money goes among the wallets: one pressed takes it all; several share it, each with a box for its part.
 */
export const SmsWallets: React.FC<{
  wallets: BucketInfo[];
  picked: BucketInfo[];
  move: MoneyMove;
  typed: Record<string, string>;
  left: number;
  onToggle: (id: string) => void;
  onType: (id: string, text: string) => void;
}> = ({ wallets, picked, move, typed, left, onToggle, onType }) => {
  // Four names don't fit across a phone.
  const phone = useMediaQuery('(max-width: 639px)');
  const fromTawarru = move.shares ? (move.shares[TAWARRU] ?? 0) > 0 : move.bucket === TAWARRU;
  return (
    <div className="flex flex-col border-t border-ink/8 pb-4 lg:pb-0">
      <p className="flex items-center min-h-12 font-sans-main text-[14px] text-ink-mute">{tr('One bucket or more, if you like')}</p>
      <ChoiceGrid
        columns={phone ? 2 : wallets.length}
        options={wallets.map((b) => ({ value: b.id, label: bucketName(b) }))}
        value={picked.map((b) => b.id)}
        onChange={onToggle}
      />
      {picked.length > 1 && (
        <SmsShares wallets={picked.map((b) => ({ id: b.id, name: bucketName(b) }))} shares={move.shares ?? {}} typed={typed} left={left} onType={onType} />
      )}
      {fromTawarru && move.type === 'withdraw' && <p className="pt-2 font-sans-main text-[14px] text-ink-mute">{tr('Taking from Tawarru\' is logged as a debt you owe yourself.')}</p>}
    </div>
  );
};
