// Questions about the money.

import { buildReport } from './report.js';
import { moneyLog, reportInput } from './reportInput.js';
import { cap, number, object } from './schema.js';

/** Amounts to the piastre (they are changed by amounts, which leaves fractions behind). */
const toCents = (balances) => Object.fromEntries(Object.entries(balances ?? {}).map(([key, n]) => [key, Math.round(n * 100) / 100]));
export function moneyTools(dashboard, now) {
  return [
    {
      name: 'haus_finance',
      description: "Money in Haus, in Egyptian pounds: the summary (banks, buckets, gold, Payit subscriptions, debts, the Future fund) and the latest entries of the log.",
      inputSchema: object({ logEntries: number('How many of the latest log entries, 30 by default') }),
      run: async ({ logEntries } = {}) => {
        const values = await dashboard();
        const log = moneyLog(values);
        return {
          summary: buildReport(reportInput(values), now()).finance,
          banks: toCents(values.finance_banks), buckets: toCents(values.finance_buckets), debts: values.finance_debts ?? [],
          subscriptions: values.finance_subscriptions ?? [], gold: values.finance_gold ?? [],
          latestLog: log.slice(0, cap(logEntries, 30)),
        };
      },
    },
  ];
}
