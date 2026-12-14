import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AppModal } from '@/ui/AppModal';
import { useBodyScrollLock } from '@/ui/useBodyScrollLock';
import { instapayFee } from '@/domain/finance/fees';
import { evalAmount, formatEGP, formatExactEGP } from '@/domain/finance/money';
import { moveError, totalOf, type MoneyMove } from '@/domain/finance/moves';
import { BUCKET_ORDER, matchMove } from '@/domain/finance/split';
import type { FinanceBanks, FinanceBuckets } from '@/domain/finance/types';
import { BANK_KEYS, BANK_LABELS, BUCKET_META } from '@/features/finance/components/visuals';
import { AmountInput, ChoiceGrid, Field, ModalForm, type Choice } from '@/features/finance/components/forms';
import { FeeField } from '@/features/finance/components/FeeField';
import { useMoveForm, type BucketChoice, type MoveDraft } from '@/features/finance/components/useMoveForm';
import { Segmented } from '@/ui/Segmented';

const TYPE_OPTIONS = [
  { value: 'deposit', label: 'Deposit' },
  { value: 'withdraw', label: 'Withdraw' },
  { value: 'match', label: 'Match' },
] as const;

/** The dialog's height with every field (a withdrawal, which adds the fee): it hangs from where that would sit, and shorter kinds end higher. */
const TALLEST = '61rem';

const TITLES: Record<MoveDraft['type'], string> = { deposit: 'Add Deposit', withdraw: 'Withdraw', match: 'Match Bank Balance' };

/**
 * One modal for moving money in a bank: deposit or withdraw an amount (optionally tagged to a
 * bucket), or "match" — type what the bank itself says you hold and the difference is booked
 * for you, untagged, so a forgotten withdrawal still gets caught. Opened from the hero buttons,
 * or from a bank row with that bank already chosen.
 */
export const MoneyMoveModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  initial: MoveDraft;
  banks: FinanceBanks;
  buckets: FinanceBuckets;
  onConfirm: (move: MoneyMove) => Promise<void>;
}> = ({ isOpen, onClose, initial, banks, buckets, onConfirm }) => {
  const { type, setType, amount, setAmount, bank, setBank, bucket, setBucket, feeChoice, setFeeChoice } = useMoveForm(isOpen, initial);
  const [saving, setSaving] = useState(false);
  useBodyScrollLock(isOpen);

  const matching = type === 'match';
  const value = evalAmount(amount);

  // What confirming would do, and why it can't yet.
  let move: MoneyMove | null = null;
  let error: string | null = 'Pick a bank';
  if (bank && matching) {
    move = Number.isFinite(value) ? matchMove(banks, bank, value) : null;
    error = move ? null : amount === '' ? 'Enter the balance' : 'Already matches';
  } else if (bank) {
    const fee = type === 'withdraw' && feeChoice === 'instapay' ? instapayFee(value) : 0;
    move = { type: type as 'deposit' | 'withdraw', amount: value, bank, bucket: bucket === 'none' ? null : bucket, fee };
    error = moveError(move, banks, buckets);
  }

  const bankOptions: Choice<keyof FinanceBanks>[] = BANK_KEYS.map((key) => ({
    value: key, label: BANK_LABELS[key], sub: formatEGP(banks[key] || 0),
  }));
  const bucketOptions: Choice<BucketChoice>[] = [
    { value: 'none', label: 'No bucket' },
    ...BUCKET_ORDER.map((key) => ({ value: key, label: BUCKET_META[key].en, sub: formatEGP(buckets[key] || 0) })),
  ];

  const submitLabel = error
    ?? (matching && move ? `Book ${move.type === 'deposit' ? '+' : '−'}${formatEGP(move.amount)}` : type === 'deposit' ? 'Confirm Deposit' : move?.fee ? `Withdraw ${formatExactEGP(totalOf(move))}` : 'Confirm Withdrawal');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!move || error || saving) return;
    setSaving(true);
    try {
      await onConfirm(move);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppModal isOpen={isOpen} onClose={onClose} title={TITLES[type]} raw maxWidth="max-w-sm" tallest={TALLEST}>
      <ModalForm
        onSubmit={submit}
        tone={type === 'withdraw' ? 'danger' : 'primary'}
        disabled={!!error || saving}
        submitLabel={submitLabel}
        tabs={<Segmented options={TYPE_OPTIONS} value={type} onChange={setType} />}
      >
        <Field label={matching ? 'Balance the bank shows' : 'Amount'}>
          <AmountInput value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus />
        </Field>
        <Field label="Bank account">
          <ChoiceGrid options={bankOptions} value={bank} onChange={setBank} />
        </Field>
        {/* Only what is below the bank changes between the three, and it fades in: the amount and the bank stay put. */}
        <motion.div key={type} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} className="flex flex-col gap-6">
          {type === 'withdraw' && <FeeField amount={value} value={feeChoice} onChange={setFeeChoice} />}
          {matching ? (
            <p className="font-mono-main text-[11px] leading-relaxed text-ink/60">The difference is booked untagged — sort it out later with Assign.</p>
          ) : (
            <Field
              label="Bucket"
              optional
              hint={type === 'withdraw' && bucket === 'tawarr2' ? "Taking from Tawarru' is logged as a debt you owe yourself." : undefined}
            >
              <ChoiceGrid options={bucketOptions} value={bucket} onChange={setBucket} />
            </Field>
          )}
        </motion.div>
      </ModalForm>
    </AppModal>
  );
};
