import { locale } from '@/lib/lang';
import React from 'react';
import { FilterSelect } from '@/ui/FilterSelect';
import { usePreference } from '@/data/usePreference';
import { oneOf } from '@/lib/useStoredState';
import { IconBanknote as Banknote } from '@/ui/icons';
import { DeleteButton } from '@/features/finance/components/lists';
import { formatEGP } from '@/domain/finance/money';
import { feesOf, groupLogsByDay, logsInRange, type LogRange } from '@/domain/finance/insights';
import type { FinanceLog } from '@/domain/finance/types';
import { tr, trStored } from '@/lib/i18n';

const RANGES: Array<{ value: LogRange; label: string }> = [
  { value: 'day', label: tr('Today') },
  { value: 'month', label: tr('This month') },
  { value: 'year', label: tr('This year') },
];

const dayHeading = (date: Date) => date.toLocaleDateString(locale(), { weekday: 'short', day: '2-digit', month: 'short' });

/** The movements for today / this month / this year, grouped by day with what came in and went out. */
export const LogsTab: React.FC<{ logs: FinanceLog[]; removeLog: (id: string) => Promise<void> }> = ({ logs, removeLog }) => {
  const [range, setRange] = usePreference<LogRange>('finance_logs_range', 'day', oneOf<LogRange>(['day', 'month', 'year']));
  const shown = logsInRange(logs, range);
  const days = groupLogsByDay(shown);
  const fees = feesOf(shown);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-sans-main font-black uppercase tracking-wide text-ink text-[14px]">{tr('Transaction Logs')}</h2>
          {fees > 0 && <p className="font-mono-main text-[10px] text-ink-mute mt-1">{tr('InstaPay fees:')} {formatEGP(fees)}</p>}
        </div>
        <FilterSelect label={tr('Showing')} value={range} onChange={setRange} options={RANGES} />
      </div>

      {days.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <div className="w-10 h-10 border border-ink/12 rounded-box flex items-center justify-center text-ink-mute"><Banknote size={18} /></div>
          <p className="font-mono-main text-[12px] uppercase tracking-widest text-ink-mute">{tr('No transactions')}</p>
        </div>
      ) : (
        <div className="space-y-8">
          {days.map((day) => (
            <section key={day.key}>
              <div className="flex items-baseline justify-between mb-3 border-b border-ink/12 pb-2">
                <h3 className="font-mono-main text-[10px] font-bold uppercase tracking-[0.25em] text-ink-mute">{dayHeading(day.date)}</h3>
                <p className="font-mono-main text-[10px] text-ink-mute space-x-4">
                  {day.deposits > 0 && <span>+{formatEGP(day.deposits)}</span>}
                  {day.withdrawals > 0 && <span>−{formatEGP(day.withdrawals)}</span>}
                </p>
              </div>
              <div className="space-y-2">
                {day.logs.map((log) => {
                  const sign = log.type === 'assign' ? (log.amount < 0 ? '−' : '+') : log.type === 'deposit' ? '+' : '−';
                  const name = log.type === 'assign' ? tr('Assign') : log.type === 'deposit' ? tr('Deposit') : tr('Withdraw');
                  return (
                    <div key={log.id} className="card group px-6 py-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-sans-main font-black uppercase tracking-widest text-ink text-[14px]">
                          {name}
                          {log.mode && (
                            <span className="font-mono-main font-normal text-ink-mute text-[10px]"> · {trStored(log.mode)}{log.category ? ` · ${trStored(log.category)}` : ''}</span>
                          )}
                        </p>
                        <p className="font-mono-main text-ink-mute mt-1 text-[12px]">
                          {[log.bank, log.bucket].filter((n): n is string => !!n).map(trStored).join(' · ') || tr('No bucket')}
                          {log.fee ? ` ${tr('· fee {fee}', { fee: formatEGP(log.fee) })}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <p className="font-mono-main font-black text-ink text-xl">{sign}{formatEGP(Math.abs(log.amount))}</p>
                        <span className="opacity-0 group-hover:opacity-100 transition-opacity">
                          <DeleteButton onClick={() => removeLog(log.id)} />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
