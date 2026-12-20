import React, { useEffect, useState } from 'react';
import { AppModal } from '@/ui/AppModal';
import { useBodyScrollLock } from '@/ui/useBodyScrollLock';
import { evalAmount, formatEGP } from '@/domain/finance/money';
import {
  assignmentError, incomeError, remainderOf, suggestAllocations, urgentDebtTotal,
  type Allocations, type Percentages,
} from '@/domain/finance/split';
import type { Debt, FinanceBanks, FinanceBuckets } from '@/domain/finance/types';
import { BANK_KEYS, BANK_LABELS } from '@/features/finance/components/visuals';
import { TAWARRU, bucketIds, bucketName, type BucketInfo } from '@/domain/finance/buckets';
import { AmountInput, ChoiceGrid, Field, ModalForm, SumInput } from '@/features/finance/components/forms';
import { useHeld } from '@/features/finance/components/useHeld';
import { tr, trStored, percent } from '@/lib/i18n';

export type SplitResult =
  | { kind: 'income'; bank: keyof FinanceBanks; amount: number; allocations: Allocations; repayUrgent: boolean }
  | { kind: 'assign'; allocations: Allocations; direction: 1 | -1 };

type BucketTexts = Record<string, string>;

const toTexts = (a: Allocations, ids: readonly string[]): BucketTexts =>
  Object.fromEntries(ids.map((key) => [key, a[key] ? String(a[key]) : '']));

const toAllocations = (texts: BucketTexts, ids: readonly string[]): Allocations => {
  const out: Allocations = {};
  for (const key of ids) {
    const value = evalAmount(texts[key]);
    if (value > 0) out[key] = value;
  }
  return out;
};

/**
 * Two jobs, one form. "Split income": an amount lands in a bank and is divided across the
 * buckets, starting from how the last one was split; what isn't given to a bucket simply stays
 * free. "Assign": move free money into buckets, or — when the buckets claim more than the banks
 * hold — say which buckets paid for what already left a bank.
 */
export const SplitModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  mode: 'income' | 'assign';
  buckets: FinanceBuckets;
  /** The buckets there are, in their order. */
  bucketList: BucketInfo[];
  /** Banks total minus buckets total (used by `assign`). */
  free: number;
  template: Percentages;
  debts: Debt[];
  onConfirm: (result: SplitResult) => Promise<void>;
}> = ({ isOpen, onClose, mode, buckets: liveBuckets, bucketList, free: liveFree, template, debts, onConfirm }) => {
  const [amount, setAmount] = useState('');
  const [bank, setBank] = useState<keyof FinanceBanks | null>(null);
  /** What's been typed in the bucket rows; null until the first edit, so they follow the suggestion. */
  const [typed, setTyped] = useState<BucketTexts | null>(null);
  const [repay, setRepay] = useState(true);
  const [saving, setSaving] = useState(false);
  const { shown: { buckets, free }, hold, release } = useHeld({ buckets: liveBuckets, free: liveFree });
  useEffect(() => { if (isOpen) release(); }, [isOpen, release]);

  useEffect(() => {
    if (!isOpen) return;
    setAmount('');
    setBank(null);
    setTyped(null);
    setRepay(true);
  }, [isOpen, mode]);
  useBodyScrollLock(isOpen);

  const taking = mode === 'assign' && free < 0;
  /** The sum being divided: the income typed in, or the free money (or shortfall) being sorted. */
  const base = mode === 'income' ? evalAmount(amount) || 0 : Math.abs(free);
  const ids = bucketIds(bucketList);
  const texts = typed ?? toTexts(mode === 'income' ? suggestAllocations(base, template, ids) : {}, ids);
  const allocations = toAllocations(texts, ids);
  const left = remainderOf(base, allocations);

  const urgentOwed = urgentDebtTotal(debts);
  const showRepay = mode === 'income' && (allocations[TAWARRU] || 0) > 0 && urgentOwed > 0;

  const error = mode === 'income'
    ? (bank ? incomeError({ bank, amount: base, allocations }) : tr('Pick a bank'))
    : assignmentError(buckets, free, allocations);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result: SplitResult | null = mode === 'income'
      ? bank && { kind: 'income', bank, amount: base, allocations, repayUrgent: showRepay && repay }
      : { kind: 'assign', allocations, direction: taking ? -1 : 1 };
    if (!result || error || saving) return;
    hold();
    setSaving(true);
    try {
      await onConfirm(result);
      onClose();
    } catch (failed) {
      release();
      throw failed;
    } finally {
      setSaving(false);
    }
  };

  const title = mode === 'income' ? tr('Split Income') : taking ? tr('Take From Buckets') : tr('Assign Money');
  const hint = mode === 'assign'
    ? taking
      ? tr('The buckets hold {amount} more than the banks — pick the buckets that money came out of.', { amount: formatEGP(Math.abs(free)) })
      : tr('You have {amount} free (in banks, in no bucket). Move some of it into buckets.', { amount: formatEGP(free) })
    : undefined;
  const remainderLabel = left < 0 ? tr('Over by') : taking ? tr('Still to sort') : tr('Stays free');

  return (
    <AppModal isOpen={isOpen} onClose={onClose} title={title} raw maxWidth="max-w-md">
      <ModalForm onSubmit={submit} scrollable disabled={!!error || saving} submitLabel={error ?? (mode === 'income' ? tr('Split') : taking ? tr('Take out') : tr('Assign'))}>
        {hint && <p className="font-mono-main text-[12px] leading-relaxed text-ink-mute">{hint}</p>}

        {mode === 'income' && (
          <>
            <Field label={tr('Amount received')}>
              <AmountInput value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus required />
            </Field>
            <Field label={tr('Landed in')}>
              <ChoiceGrid
                options={BANK_KEYS.map((key) => ({ value: key, label: trStored(BANK_LABELS[key]) }))}
                value={bank}
                onChange={setBank}
              />
            </Field>
          </>
        )}

        <Field label={taking ? tr('Take from') : tr('Split across')}>
          <div className="flex flex-col gap-2">
            {bucketList.map(({ id: key, name }) => {
              const value = allocations[key] || 0;
              return (
                <div key={key} className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-sans-main text-[12px] font-bold uppercase tracking-wide">{bucketName({ name })}</p>
                    <p className="font-mono-main text-[10px] text-ink-mute">{formatEGP(buckets[key] || 0)}</p>
                  </div>
                  {base > 0 && value > 0 && (
                    <span className="font-mono-main text-[10px] w-10 text-end text-ink-mute">{percent(Math.round((value / base) * 100))}</span>
                  )}
                  <SumInput
                    placeholder="0"
                    value={texts[key]}
                    onChange={(e) => setTyped({ ...texts, [key]: e.target.value })}
                    className="!w-28 !py-2 !text-[14px] text-end"
                  />
                </div>
              );
            })}
          </div>
        </Field>

        <p className={`font-mono-main text-[12px] flex justify-between ${left < 0 ? 'text-rust' : 'text-ink-mute'}`}>
          <span>{remainderLabel}</span>
          <span className="font-bold">{formatEGP(Math.abs(left))}</span>
        </p>

        {showRepay && (
          <button
            type="button"
            onClick={() => setRepay((r) => !r)}
            className={`cursor-pointer text-start px-5 py-3 border rounded-full transition-colors font-mono-main text-[12px] ${repay ? 'bg-ink text-paper border-ink' : 'bg-transparent text-ink-mute border-ink/12 hover:bg-ink/5 hover:text-ink'}`}
          >
            {repay ? '✓ ' : ''}{tr('Also clear the Urgent debt (')}{formatEGP(Math.min(allocations[TAWARRU] || 0, urgentOwed))} {tr('of')} {formatEGP(urgentOwed)})
          </button>
        )}
      </ModalForm>
    </AppModal>
  );
};
