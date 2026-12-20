import { describe, expect, it } from 'vitest';
import { smsKey } from '@/domain/finance/bankSms';
import { previewSms, smsInBuckets, smsTitle } from '@/domain/finance/smsInbox';
import type { FinanceLog, PendingSms } from '@/domain/finance/types';

const banks = { cib: 0, ahly_main: 500, ahly_meeza: 100, bm: 0 };
const SENT = 'تم تنفيذ تحويل لحظي من حسابكم رقم 1111 بمبلغ 145.00 جم إلى SARA M**** رقم مرجعي 100000000001 يوم 12-12 للمزيد اتصل بـ 19623';
const item = (text: string): PendingSms => ({ id: 'a', text });

describe('previewSms', () => {
  it('shows the bank before and after, the InstaPay fee included', () => {
    const { read } = previewSms(item(SENT), banks, []);
    expect(read).toMatchObject({ before: 500, after: 354.5, error: null, move: { amount: 145, fee: 0.5 } });
    expect(smsTitle(read!.sms)).toBe('InstaPay sent');
  });

  it('says why it cannot be booked', () => {
    expect(previewSms(item(SENT), { ...banks, ahly_main: 10 }, []).read?.error).toBe('More than the bank holds');
  });

  it('notices a message that was booked before', () => {
    const log: FinanceLog = { id: 'l', type: 'withdraw', amount: 145.5, bank: 'Ahly Main', sms: smsKey(SENT), timestamp: '2026-12-13T09:00:00.000Z' };
    expect(previewSms(item(`  ${SENT}  `), banks, [log]).read?.recordedAt).toBe(log.timestamp);
  });

  it('keeps a message it cannot read, with nothing to book', () => {
    expect(previewSms(item('hello'), banks, []).read).toBeNull();
  });
});

describe('smsInBuckets', () => {
  const move = previewSms(item(SENT), banks, []).read!.move;

  it('puts the move in a wallet, or in none', () => {
    expect(smsInBuckets(move, ['sadaqa'], {}, banks, { sadaqa: 200 })).toEqual({ move: { ...move, bucket: 'sadaqa' }, left: 0, error: null });
    expect(smsInBuckets(move, [], {}, banks, {}).error).toBeNull();
  });

  it('says when the wallet holds less than the move', () => {
    expect(smsInBuckets(move, ['sadaqa'], {}, banks, { sadaqa: 10 }).error).toBe('More than the bucket holds');
  });
});
