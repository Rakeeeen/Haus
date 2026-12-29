import type { FinanceLog } from '@/domain/finance/types';

/**
 * The money log is kept a document a month, so it never grows past what one document holds. Everything written before
 * that stays in the one old document, untouched: the two are read as one.
 */
export const OLD_LOG_DOC = 'finance_logs';
const MONTH = `${OLD_LOG_DOC}_`;

/** By the month of the line's own stamp (UTC), so every device files it, and finds it again, in the same place. */
export const logDocOf = (log: FinanceLog): string => MONTH + log.timestamp.slice(0, 7);

/** The first and last month document of `now`'s year: the log shows no further back than "this year". */
export function yearOfLogDocs(now: Date = new Date()): [string, string] {
  const year = now.getUTCFullYear();
  return [`${MONTH}${year}-01`, `${MONTH}${year}-12`];
}

/** The old log and the months as one list, newest first, each line once. */
export function mergeLogs(old: FinanceLog[], months: FinanceLog[][]): FinanceLog[] {
  const byId = new Map<string, FinanceLog>();
  for (const log of [old, ...months].flat()) byId.set(log.id, log);
  return [...byId.values()].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}
