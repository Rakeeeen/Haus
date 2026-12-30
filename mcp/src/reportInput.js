/** The money log, newest first: the old document and the month ones (src/domain/finance/logBook.ts). */
export const moneyLog = (values) => Object.entries(values)
  .filter(([id]) => id === 'finance_logs' || id.startsWith('finance_logs_'))
  .flatMap(([, lines]) => (Array.isArray(lines) ? lines : []))
  .sort((a, b) => String(b.timestamp ?? '').localeCompare(String(a.timestamp ?? '')));

/** The dashboard values under the names the report builder reads (the same list as features/report/collect.js). */
export function reportInput(values) {
  const get = (key, fallback) => values[key] ?? fallback;
  return {
    glasses: get('hydration_glasses', 0), waterGoal: get('water_goal', null), hydrationHistory: get('hydration_history', {}), dailyHistory: get('daily_history', {}),
    pomodoroWeek: get('pomodoro_week', null), pomodoroHistory: get('pomodoro_history', {}), pomodoroLogs: get('pomodoro_logs', []),
    banks: get('finance_banks', {}), buckets: get('finance_buckets', {}), gold: get('finance_gold', []), goldPrices: get('gold_prices', null),
    thndr: get('finance_thndr', []), thndrFlows: get('finance_thndr_flows', []), subscriptions: get('finance_subscriptions', []),
    debts: get('finance_debts', []), logs: moneyLog(values), salary: get('finance_salary', null), bucketList: get('finance_bucket_list', null),
  };
}
