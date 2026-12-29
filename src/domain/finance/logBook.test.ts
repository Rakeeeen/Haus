import { describe, expect, it } from 'vitest';
import { logDocOf, mergeLogs, OLD_LOG_DOC, yearOfLogDocs } from '@/domain/finance/logBook';
import type { FinanceLog } from '@/domain/finance/types';

const line = (id: string, timestamp: string): FinanceLog => ({ id, timestamp, type: 'deposit', amount: 1, bank: 'CIB' });

describe('the money log, a document a month (SPEC 9.16)', () => {
  it('files a line by the month of its stamp, the same on every device', () => {
    expect(logDocOf(line('a', '2026-12-31T23:30:00.000Z'))).toBe('finance_logs_2026-12');
    expect(OLD_LOG_DOC).toBe('finance_logs');
  });

  it('asks for this year’s months only', () => {
    expect(yearOfLogDocs(new Date('2027-03-10T12:00:00Z'))).toEqual(['finance_logs_2027-01', 'finance_logs_2027-12']);
  });

  it('reads the old log and the months as one, newest first, each line once', () => {
    const old = [line('b', '2026-12-02T10:00:00.000Z'), line('a', '2026-12-01T10:00:00.000Z')];
    const months = [[line('d', '2026-12-04T10:00:00.000Z'), line('b', '2026-12-02T10:00:00.000Z')], [line('c', '2027-01-03T10:00:00.000Z')]];
    expect(mergeLogs(old, months).map((l) => l.id)).toEqual(['c', 'd', 'b', 'a']);
  });
});
