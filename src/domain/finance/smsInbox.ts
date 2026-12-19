import { readBankSms, smsKey, type BankSms } from '@/domain/finance/bankSms';
import { EMPTY_BUCKETS } from '@/domain/finance/defaults';
import { instapayFee } from '@/domain/finance/fees';
import { applyMove, moveError, type MoneyMove } from '@/domain/finance/moves';
import type { FinanceBanks, FinanceBuckets, FinanceLog, PendingSms } from '@/domain/finance/types';
import { tr } from '@/lib/i18n';

/** The movement a message asks to be booked. Sending by InstaPay costs a fee; receiving and paying by card do not. */
export const smsMove = (sms: BankSms): MoneyMove => ({
  type: sms.type, amount: sms.amount, bank: sms.bank, bucket: null,
  fee: sms.type === 'withdraw' && sms.instant ? instapayFee(sms.amount) : 0,
});

/** A message's move put in a wallet (null: none), and why it then can't be booked. */
export function smsInBucket(move: MoneyMove, bucket: string | null, banks: FinanceBanks, buckets: FinanceBuckets): { move: MoneyMove; error: string | null } {
  const tagged = { ...move, bucket };
  return { move: tagged, error: moveError(tagged, banks, buckets) };
}

export const smsTitle = (sms: BankSms): string => {
  if (sms.type === 'deposit') return sms.instant ? tr('InstaPay received') : tr('Salary');
  return sms.instant ? tr('InstaPay sent') : tr('Card payment');
};

/** The money window filled in from a waiting message, for when something has to be changed before confirming. */
export const pendingDraft = (item: PendingSms, sms: BankSms) => ({
  type: sms.type, bank: sms.bank, amount: String(sms.amount), smsId: item.id,
  fee: sms.instant ? ('instapay' as const) : ('none' as const),
});

/** What a waiting message would do if confirmed now. */
export interface SmsPreview {
  item: PendingSms;
  /** Null when Haus can't read the message (any more). */
  read: null | {
    sms: BankSms;
    move: MoneyMove;
    before: number;
    after: number;
    /** Why it can't be booked as it stands, or null. */
    error: string | null;
    /** When this same message was already booked, if it was. */
    recordedAt?: string;
  };
}

export function previewSms(item: PendingSms, banks: FinanceBanks, logs: readonly FinanceLog[]): SmsPreview {
  const sms = readBankSms(item.text);
  if (!sms) return { item, read: null };
  const move = smsMove(sms);
  const key = smsKey(item.text);
  const recordedAt = logs.find((log) => log.sms === key)?.timestamp;
  return {
    item,
    read: {
      sms, move,
      before: banks[sms.bank] || 0,
      after: applyMove(banks, EMPTY_BUCKETS, move).banks[sms.bank],
      error: moveError(move, banks, EMPTY_BUCKETS),
      ...(recordedAt ? { recordedAt } : {}),
    },
  };
}
