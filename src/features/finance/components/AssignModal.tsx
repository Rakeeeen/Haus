import React, { useEffect, useState } from 'react';
import { AppModal } from '@/ui/AppModal';
import { useBodyScrollLock } from '@/ui/useBodyScrollLock';
import { evalAmount, formatEGP } from '@/domain/finance/money';
import {
  assignmentError, remainderOf, type Allocations,
} from '@/domain/finance/split';
import type { FinanceBuckets } from '@/domain/finance/types';
import { bucketIds, bucketName, type BucketInfo } from '@/domain/finance/buckets';
import { Field, ModalForm, SumInput } from '@/features/finance/components/forms';
import { useHeld } from '@/features/finance/components/useHeld';
import { tr, percent } from '@/lib/i18n';

export interface AssignResult { allocations: Allocations; direction: 1 | -1 }

type BucketTexts = Record<string, string>;

const toAllocations = (texts: BucketTexts, ids: readonly string[]): Allocations => {
  const out: Allocations = {};
  for (const key of ids) {
    const value = evalAmount(texts[key] ?? '');
    if (value > 0) out[key] = value;
  }
  return out;
};

/**
 * Moves free money into buckets, or — when the buckets claim more than the banks hold — says which buckets paid for what
 * already left a bank.
 */
export const AssignModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  buckets: FinanceBuckets;
  /** The buckets there are, in their order. */
  bucketList: BucketInfo[];
  /** Banks total minus buckets total. */
  free: number;
  onConfirm: (result: AssignResult) => Promise<void>;
}> = ({ isOpen, onClose, buckets: liveBuckets, bucketList, free: liveFree, onConfirm }) => {
  const [texts, setTexts] = useState<BucketTexts>({});
  const [saving, setSaving] = useState(false);
  const { shown: { buckets, free }, hold, release } = useHeld({ buckets: liveBuckets, free: liveFree });
  useEffect(() => { if (isOpen) release(); }, [isOpen, release]);
  useEffect(() => { if (isOpen) setTexts({}); }, [isOpen]);
  useBodyScrollLock(isOpen);

  const taking = free < 0;
  /** The sum being sorted: the free money, or the shortfall. */
  const base = Math.abs(free);
  const allocations = toAllocations(texts, bucketIds(bucketList));
  const left = remainderOf(base, allocations);
  const error = assignmentError(buckets, free, allocations);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (error || saving) return;
    hold();
    setSaving(true);
    try {
      await onConfirm({ allocations, direction: taking ? -1 : 1 });
      onClose();
    } catch (failed) {
      release();
      throw failed;
    } finally {
      setSaving(false);
    }
  };

  const hint = taking
    ? tr('The buckets hold {amount} more than the banks — pick the buckets that money came out of.', { amount: formatEGP(base) })
    : tr('You have {amount} free (in banks, in no bucket). Move some of it into buckets.', { amount: formatEGP(free) });
  const remainderLabel = left < 0 ? tr('Over by') : taking ? tr('Still to sort') : tr('Stays free');

  return (
    <AppModal isOpen={isOpen} onClose={onClose} title={taking ? tr('Take From Buckets') : tr('Assign Money')} raw maxWidth="max-w-md">
      <ModalForm onSubmit={submit} scrollable disabled={!!error || saving} submitLabel={error ?? (taking ? tr('Take out') : tr('Assign'))}>
        <p className="font-mono-main text-[12px] leading-relaxed text-ink-mute">{hint}</p>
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
                    value={texts[key] ?? ''}
                    onChange={(e) => setTexts({ ...texts, [key]: e.target.value })}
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
      </ModalForm>
    </AppModal>
  );
};
