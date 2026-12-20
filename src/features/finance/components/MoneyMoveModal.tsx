import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AppModal } from '@/ui/AppModal';
import { useBodyScrollLock } from '@/ui/useBodyScrollLock';
import { instapayFee } from '@/domain/finance/fees';
import { evalAmount, formatEGP } from '@/domain/finance/money';
import { applyMove, moveError, totalOf, type MoneyMove } from '@/domain/finance/moves';
import { bucketMatchError, matchBucket, matchMove, type BucketMatch } from '@/domain/finance/split';
import type { FinanceBanks, FinanceBuckets } from '@/domain/finance/types';
import { BANK_KEYS, BANK_LABELS } from '@/features/finance/components/visuals';
import { FUTURE, TAWARRU, bucketName, type BucketInfo } from '@/domain/finance/buckets';
import { AmountInput, ChoiceGrid, Field, ModalForm, type Choice } from '@/features/finance/components/forms';
import { FeeField } from '@/features/finance/components/FeeField';
import { useHeld } from '@/features/finance/components/useHeld';
import { useMoveForm, type BucketChoice, type MoveDraft } from '@/features/finance/components/useMoveForm';
import { Segmented } from '@/ui/Segmented';
import { tr, trStored } from '@/lib/i18n';

const TYPE_OPTIONS = [
  { value: 'deposit', label: tr('Deposit') },
  { value: 'withdraw', label: tr('Withdraw') },
  { value: 'match', label: tr('Match') },
] as const;

/** The dialog's height with every field (a withdrawal, which adds the fee): it hangs from where that would sit, and shorter kinds end higher. */
const TALLEST = '61rem';

const TITLES: Record<MoveDraft['type'], string> = { deposit: tr('Add Deposit'), withdraw: tr('Withdraw'), match: tr('Match Balances') };

const matchLabel = (move: MoneyMove | null, bucketMatch: BucketMatch | null, list: readonly BucketInfo[]) => {
  if (move && bucketMatch) return tr('Match both');
  const named = bucketMatch && list.find((b) => b.id === bucketMatch.bucket);
  if (bucketMatch) return tr('Set {bucket} to {amount}', { bucket: named ? bucketName(named) : '', amount: formatEGP(bucketMatch.value) });
  return move ? tr('Book {amount}', { amount: `${move.type === 'deposit' ? '+' : '−'}${formatEGP(move.amount)}` }) : '';
};

/**
 * One modal for moving money in a bank: deposit or withdraw an amount (optionally tagged to a
 * bucket), or "match" — type what the bank itself says you hold and the difference is booked
 * for you, untagged, so a forgotten withdrawal still gets caught; a bucket can be set the same way, to what it should
 * hold, with or without a bank. Opened from the hero buttons,
 * or from a bank row with that bank already chosen.
 */
export const MoneyMoveModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  initial: MoveDraft;
  banks: FinanceBanks;
  buckets: FinanceBuckets;
  /** The buckets there are, in their order. */
  bucketList: BucketInfo[];
  onConfirm: (move: MoneyMove | null, bucketMatch: BucketMatch | null) => Promise<void>;
}> = ({ isOpen, onClose, initial, banks: liveBanks, buckets: liveBuckets, bucketList, onConfirm }) => {
  const { type, setType, amount, setAmount, bank, setBank, bucket, setBucket, bucketAmount, setBucketAmount, feeChoice, setFeeChoice } = useMoveForm(isOpen, initial);
  const [saving, setSaving] = useState(false);
  const { shown: { banks, buckets }, hold, release } = useHeld({ banks: liveBanks, buckets: liveBuckets });
  useEffect(() => { if (isOpen) release(); }, [isOpen, release]);
  useBodyScrollLock(isOpen);

  const matching = type === 'match';
  const value = evalAmount(amount);

  // What confirming would do, and why it can't yet.
  let move: MoneyMove | null = null;
  let bucketMatch: BucketMatch | null = null;
  let error: string | null = tr('Pick a bank');
  if (matching) {
    move = bank && Number.isFinite(value) ? matchMove(banks, bank, value) : null;
    const typed = evalAmount(bucketAmount);
    bucketMatch = bucket !== 'none' && Number.isFinite(typed) ? matchBucket(buckets, bucket, typed) : null;
    const banksAfter = move ? applyMove(banks, buckets, move).banks : banks;
    if (amount !== '' && !bank) error = tr('Pick a bank');
    else if (bucket !== 'none' && bucketAmount === '') error = tr('Enter the bucket balance');
    else if (!move && !bucketMatch) error = amount === '' && bucketAmount === '' ? tr('Enter a balance') : tr('Already matches');
    else error = bucketMatch ? bucketMatchError(banksAfter, buckets, bucketMatch) : null;
  } else if (bank) {
    const fee = type === 'withdraw' && feeChoice === 'instapay' ? instapayFee(value) : 0;
    move = { type: type as 'deposit' | 'withdraw', amount: value, bank, bucket: bucket === 'none' ? null : bucket, fee };
    error = moveError(move, banks, buckets);
  }

  const bankOptions: Choice<keyof FinanceBanks>[] = BANK_KEYS.map((key) => ({
    value: key, label: trStored(BANK_LABELS[key]), sub: formatEGP(banks[key] || 0),
  }));
  const bucketOptions: Choice<BucketChoice>[] = [
    { value: 'none', label: tr('No bucket') },
    ...bucketList.map((b) => ({ value: b.id, label: bucketName(b), sub: formatEGP(buckets[b.id] || 0) })),
  ];

  const submitLabel = error
    ?? (matching ? matchLabel(move, bucketMatch, bucketList) : type === 'deposit' ? tr('Confirm Deposit') : move?.fee ? tr('Withdraw {amount}', { amount: formatEGP(totalOf(move)) }) : tr('Confirm Withdrawal'));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (error || saving) return;
    hold();
    setSaving(true);
    try {
      await onConfirm(move, bucketMatch);
      onClose();
    } catch (failed) {
      release();
      throw failed;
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
        <Field label={matching ? tr('Balance the bank shows') : tr('Amount')} optional={matching}>
          <AmountInput value={amount} onChange={(e) => setAmount(e.target.value)} required={!matching} autoFocus />
        </Field>
        <Field label={tr('Bank account')}>
          <ChoiceGrid options={bankOptions} value={bank} onChange={setBank} />
        </Field>
        {/* Only what is below the bank changes between the three, and it fades in: the amount and the bank stay put. */}
        <motion.div key={type} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} className="flex flex-col gap-6">
          {type === 'withdraw' && <FeeField amount={value} value={feeChoice} onChange={setFeeChoice} />}
          {matching ? (
            <>
              <p className="font-mono-main text-[12px] leading-relaxed text-ink-mute">{tr('The bank\'s difference is booked untagged — sort it out later with Assign.')}</p>
              <Field label={tr('Bucket')} optional>
                <ChoiceGrid options={bucketOptions} value={bucket} onChange={setBucket} />
              </Field>
              {bucket !== 'none' && (
                <Field
                  label={tr('Balance the bucket should hold')}
                  hint={bucket === FUTURE ? tr('Cash only: gold and Thndr are counted on top.') : tr('Sets the bucket. No bank moves.')}
                >
                  <AmountInput value={bucketAmount} onChange={(e) => setBucketAmount(e.target.value)} />
                </Field>
              )}
            </>
          ) : (
            <Field
              label={tr('Bucket')}
              optional
              hint={type === 'withdraw' && bucket === TAWARRU ? tr('Taking from Tawarru\' is logged as a debt you owe yourself.') : undefined}
            >
              <ChoiceGrid options={bucketOptions} value={bucket} onChange={setBucket} />
            </Field>
          )}
        </motion.div>
      </ModalForm>
    </AppModal>
  );
};
