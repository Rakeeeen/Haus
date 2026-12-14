import { useEffect, useState } from 'react';
import type { FinanceBanks, FinanceBuckets } from '@/domain/finance/types';
import type { FeeChoice } from '@/features/finance/components/FeeField';

export interface MoveDraft {
  type: 'deposit' | 'withdraw' | 'match';
  bank: keyof FinanceBanks | null;
}

export type BucketChoice = keyof FinanceBuckets | 'none';

/** What is typed and picked in the money dialog, started afresh from `initial` each time it opens. */
export function useMoveForm(isOpen: boolean, initial: MoveDraft) {
  const [type, setType] = useState<MoveDraft['type']>(initial.type);
  const [amount, setAmount] = useState('');
  const [bank, setBank] = useState<keyof FinanceBanks | null>(initial.bank);
  const [bucket, setBucket] = useState<BucketChoice>('none');
  // InstaPay unless said otherwise: that is how money usually leaves, and the point is not to work the fee out by hand.
  const [feeChoice, setFeeChoice] = useState<FeeChoice>('instapay');

  useEffect(() => {
    if (!isOpen) return;
    setType(initial.type);
    setBank(initial.bank);
    setAmount('');
    setBucket('none');
    setFeeChoice('instapay');
  }, [isOpen, initial]);

  return { type, setType, amount, setAmount, bank, setBank, bucket, setBucket, feeChoice, setFeeChoice };
}
