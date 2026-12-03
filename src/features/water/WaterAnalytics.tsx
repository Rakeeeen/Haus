import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine, Cell } from 'recharts';
import { usePreference } from '@/data/usePreference';
import { oneOf } from '@/lib/useStoredState';
import { niceTicks } from '@/lib/charts';
import { ChartTooltip } from '@/ui/ChartTooltip';
import { FilterSelect, PERIOD_OPTIONS } from '@/ui/FilterSelect';
import { buildPeriodReports, periodMultiplier, type ReportView } from '@/domain/report';

/** The glasses over the week, month or year, against the goal. */
export const WaterAnalytics: React.FC<{ history: Record<string, number>; glasses: number; goal: number }> = ({ history, glasses, goal }) => {
  const [reportView, setReportView] = usePreference<ReportView>('water_report_period', 'week', oneOf<ReportView>(['week', 'month', 'year']));
  // buildPeriodReports adds today's archived tally (history) to the live counter itself, so it is
  // given the live counter alone — passing the archived value too would count it twice.
  const reports = buildPeriodReports(history, glasses);
  const target = goal * periodMultiplier(reportView);

  return (
    <div className="card">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-8">
        <h2 className="text-silver font-sans-main text-2xl font-black uppercase tracking-tight">Analytics</h2>

        <FilterSelect label="Period" value={reportView} onChange={setReportView} options={PERIOD_OPTIONS} />
      </div>

      <div className="h-[280px] w-full">
        <ResponsiveContainer>
          <BarChart data={reports[reportView]} margin={{ top: 16, right: 8, left: -10, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--ink)" strokeOpacity={0.05} strokeDasharray="0" />
            <XAxis
              dataKey="name"
              tick={{ fill: 'var(--ink)', opacity: 0.3, fontSize: 10, fontWeight: 700, fontFamily: 'Geist Mono Digits, General Sans, sans-serif' }}
              axisLine={false}
              tickLine={false}
              dy={10}
            />
            <YAxis
              tick={{ fill: 'var(--ink)', opacity: 0.3, fontSize: 10, fontWeight: 700, fontFamily: 'Geist Mono Digits, General Sans, sans-serif' }}
              axisLine={false}
              tickLine={false}
              width={32}
              domain={[0, (dataMax: number) => Math.max(dataMax, target)]}
              ticks={(() => {
                // Nice round intermediate steps, but the final tick always lands
                // exactly on the real goal (12/84/360) instead of overshooting it.
                const ticks = niceTicks(target).filter(t => t <= target);
                if (ticks[ticks.length - 1] !== target) ticks.push(target);
                return ticks;
              })()}
            />
            <Tooltip
              cursor={{ fill: 'var(--ink)', fillOpacity: 0.04 }}
              content={
                <ChartTooltip
                  unit="Glasses"
                  getTipMessage={(val) =>
                    val >= target ? 'Goal Achieved' : 'Hydration Pending'
                  }
                />
              }
            />
            <ReferenceLine
              y={target}
              stroke="var(--ink)"
              strokeOpacity={0.15}
              strokeDasharray="4 4"
              strokeWidth={1}
              label={{
                value: String(target),
                position: 'insideTopRight',
                fill: 'var(--ink)',
                fontSize: 10,
                fontWeight: 900,
                opacity: 0.25,
                fontFamily: 'Geist Mono Digits, General Sans, sans-serif',
              }}
            />
            <Bar dataKey="value" maxBarSize={36} radius={[4, 4, 0, 0]}>
              {reports[reportView].map((_, i) => (
                <Cell key={i} fill="var(--ink)" />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Stats Footer */}
      <div className="flex items-center justify-between border-t border-ink/5 pt-5 mt-4">
        <span className="font-mono-main text-[10px] uppercase tracking-widest text-ink/30 font-bold">
          Daily Target: {goal} Glasses
        </span>
        <span className="font-mono-main text-[10px] uppercase tracking-widest text-ink/30 font-bold">
          {reportView === 'week' ? 'This Week' : reportView === 'month' ? 'This Month' : 'This Year'}
        </span>
      </div>
    </div>
  );
};
