import { useEffect, useState } from 'react';
import type { FinanceBanks, FinanceBuckets } from '@/domain/finance/types';
import type { FeeChoice } from '@/features/finance/components/FeeField';

export interface MoveDraft {
  type: 'deposit' | 'withdraw' | 'match';
  bank: keyof FinanceBanks | null;
  /** Already known (read from a bank's message): filled in, and still editable. */
  amount?: string;
  fee?: FeeChoice;
  /** The waiting bank message this came from: confirming the move takes it off the list. */
  smsId?: string;
}

export type BucketChoice = keyof FinanceBuckets | 'none';

/** What is typed and picked in the money dialog, started afresh from `initial` each time it opens. */
export function useMoveForm(isOpen: boolean, initial: MoveDraft) {
  const [type, setType] = useState<MoveDraft['type']>(initial.type);
  const [amount, setAmount] = useState(initial.amount ?? '');
  const [bank, setBank] = useState<keyof FinanceBanks | null>(initial.bank);
  const [bucket, setBucket] = useState<BucketChoice>('none');
  // Match only: what the picked bucket should hold.
  const [bucketAmount, setBucketAmount] = useState('');
  // InstaPay unless said otherwise: that is how money usually leaves, and the point is not to work the fee out by hand.
  const [feeChoice, setFeeChoice] = useState<FeeChoice>(initial.fee ?? 'instapay');

  useEffect(() => {
    if (!isOpen) return;
    setType(initial.type);
    setBank(initial.bank);
    setAmount(initial.amount ?? '');
    setBucket('none');
    setBucketAmount('');
    setFeeChoice(initial.fee ?? 'instapay');
  }, [isOpen, initial]);

  return { type, setType, amount, setAmount, bank, setBank, bucket, setBucket, bucketAmount, setBucketAmount, feeChoice, setFeeChoice };
}
