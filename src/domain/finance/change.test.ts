import { describe, expect, it } from 'vitest';
import { assignChange, moveChange, type Names } from '@/domain/finance/change';
import type { MoneyMove } from '@/domain/finance/moves';

const now = new Date('2026-12-15T10:00:00Z');
let n = 0;
const names: Names = { bank: (id) => id.toUpperCase(), bucket: (id) => `«${id}»`, id: () => `x${++n}` };
const move = (over: Partial<MoneyMove>): MoneyMove => ({ type: 'withdraw', amount: 100, bank: 'cib', bucket: null, ...over });

describe('a money move as one change (SPEC 9.9)', () => {
  it('says how much each balance changes, never what it becomes', () => {
    const change = moveChange(move({ fee: 0.5, bucket: 'basmala' }), null, names, now);
    expect(change.banks).toEqual({ cib: -100.5 });
    expect(change.buckets).toEqual({ basmala: -100.5 });
    expect(change.logs).toEqual([{ id: expect.any(String), timestamp: now.toISOString(), type: 'withdraw', amount: 100.5, fee: 0.5, bank: 'CIB', bucket: '«basmala»', mode: 'manual' }]);
    expect(change.debts).toEqual([]);
  });

  it('writes a line for each bucket’s part and one for what stays free, and a debt for the urgent fund', () => {
    const change = moveChange(move({ amount: 300, shares: { tawarr2: 100, basmala: 150 } }), null, names, now);
    expect(change.buckets).toEqual({ tawarr2: -100, basmala: -150 });
    expect(change.logs.map((l) => l.amount)).toEqual([100, 150, 50]);
    expect(change.debts).toEqual([{ id: expect.any(String), personName: 'Urgent', amount: 100, type: 'owed_by_me' }]);
  });

  it('joins a bucket set by hand with the move that goes with it', () => {
    const change = moveChange(move({ type: 'deposit', bucket: 'basmala' }), { bucket: 'sadaqa', value: 70, delta: 20 }, names, now);
    expect(change.buckets).toEqual({ sadaqa: 20, basmala: 100 });
    expect(change.logs.map((l) => [l.type, l.mode, l.amount])).toEqual([['assign', 'reconcile', 20], ['deposit', 'manual', 100]]);
  });

  it('an assignment moves no bank, and a part of zero is not written', () => {
    const change = assignChange({ basmala: 150, sadaqa: 0 }, -1, names, now);
    expect(change.banks).toEqual({});
    expect(change.buckets).toEqual({ basmala: -150 });
    expect(change.logs).toEqual([expect.objectContaining({ type: 'assign', amount: -150, bank: '', bucket: '«basmala»' })]);
  });
});
