import { pushUndo, valueStep } from '@/lib/undoStack';
import React, { useState } from 'react';
import { Button } from '@/ui/Button';
import { NAME } from '@/constants/brand';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { usePrayer } from '@/data/usePrayer';
import { currentDayRole } from '@/data/dataScope';
import { useFridayGate } from '@/data/useFridayGate';
import { niceTicks } from '@/lib/charts';
import { ChartTooltip } from '@/ui/ChartTooltip';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine, Cell } from 'recharts';
import {
  IconRotateCcw as RotateCcw, IconUndo2 as Undo2, IconPlus as Plus,
} from '@/ui/icons';
import { FilterSelect, PERIOD_OPTIONS } from '@/ui/FilterSelect';
import { isWaterClosedFor, closedWaterDayKey } from '@/domain/dayRules';
import { applyLateGlass } from '@/domain/water';
import { buildPeriodReports, periodMultiplier, type ReportView } from '@/domain/report';
import { DotMatrixText } from '@/ui/DotMatrixText';
import { PageHeader } from '@/ui/PageHeader';


interface WaterProps {
  navigate: (to: string) => void;
}

export const Water: React.FC<WaterProps> = ({ navigate }) => {
  const [glasses, setGlasses] = useFirebaseSync<number>('hydration_glasses', 0);
  const [history, setHistory] = useFirebaseSync<Record<string, number>>('hydration_history', {});
  const [lastResetDate] = useFirebaseSync<string>('system_last_reset_date', '');
  const [reportView, setReportView] = useState<ReportView>('week');
  const goal = 12;

  React.useEffect(() => {
    document.title = `${NAME} — Water`;
  }, []);

  // Day is archived/reset at the real Maghrib time (from the prayer API, refreshed
  // daily) and reopens at the real Fajr time. Locking adds during this window prevents
  // new water from being misattributed to the day that was just closed out.
  const { times } = usePrayer();
  const [now, setNow] = useState(() => new Date());
  React.useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  const role = currentDayRole();
  const isLocked = isWaterClosedFor(role, times, now);
  const { friday, includedToday, includeToday } = useFridayGate(now);
  const fridayLocked = friday && !includedToday;

  const addGlass = () => {
    if (isLocked || fridayLocked) return;
    const before = glasses;
    setGlasses(before + 1);
    pushUndo({ label: 'A glass of water', undo: valueStep(setGlasses, before + 1, before) });
  };

  // A glass drunk while water is closed still belongs to the day that just closed out.
  const closedDayKey = closedWaterDayKey(role, times, now);
  // While water is closed the live counter is zeroed and the day's tally sits in history.
  const shownGlasses = isLocked ? glasses + (history[closedDayKey] || 0) : glasses;
  const addLateGlass = () => {
    if (!isLocked || fridayLocked) return;
    const next = applyLateGlass({ glasses, history }, lastResetDate, closedDayKey);
    const before = { glasses, history };
    setGlasses(next.glasses);
    setHistory(next.history);
    pushUndo({ label: 'A late glass of water', undo: valueStep((v: typeof before) => { setGlasses(v.glasses); setHistory(v.history); }, next, before) });
  };

  const reset = () => {
    if (isLocked) return;
    const before = glasses;
    setGlasses(0);
    if (before > 0) pushUndo({ label: 'Reset the glasses', undo: valueStep(setGlasses, 0, before) });
  };

  const undo = () => {
    if (isLocked) return;
    if (glasses <= 0) return;
    const before = glasses;
    setGlasses(before - 1);
    pushUndo({ label: 'Removed a glass', undo: valueStep(setGlasses, before - 1, before) });
  };

  // --- ANALYTICS ---
  // buildPeriodReports adds today's archived tally (history) to the live counter itself, so it is
  // given the live counter alone — passing the archived value too would count it twice.
  const reports = buildPeriodReports(history, glasses);
  const target = goal * periodMultiplier(reportView);

  return (
    <div className="min-h-screen text-ink py-6 md:py-12 px-6 md:px-12 lg:px-20 font-sans-main flex flex-col transition-colors duration-300">

      <PageHeader crumbs={[{ label: 'Home', to: 'home' }, { label: 'Water' }]} title="Water" navigate={navigate} />

      {/* MAIN CONTENT */}
      <main className="w-full max-w-[1000px] mx-auto flex flex-col gap-6">

        {/* HERO COUNTER CARD */}
        <div className="card !p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-10">
          <div className="flex-grow flex flex-col sm:flex-row sm:items-center gap-8">
            <div className="flex items-center gap-6">
              <DotMatrixText text={String(shownGlasses)} />
              <div className="flex items-center gap-4 self-end pb-1">
                <span className="font-mono-main text-4xl font-black text-ink/20">/</span>
                <DotMatrixText
                  text={String(goal)}
                  dotSizeClassName="w-1.5 h-1.5 sm:w-2 sm:h-2"
                  gapClassName="gap-0.5 sm:gap-1"
                />
              </div>
            </div>
            <span className="font-sans-main text-xs font-bold uppercase tracking-widest text-ink/40">
              glasses today
            </span>
          </div>

          <div className="flex flex-col gap-3 min-w-[180px]">
            {fridayLocked ? (
              <Button onClick={includeToday} className="w-full text-center leading-snug">
                It's Jumu'ah — count today anyway?
              </Button>
            ) : isLocked ? (
              <Button
                onClick={addLateGlass}
                data-tip="Water is closed — this counts toward the day that just ended"
                className="w-full"
              >
                <Plus size={16} />
                Late Glass
              </Button>
            ) : (
              <Button onClick={addGlass} className="w-full">
                <Plus size={16} />
                Add Glass
              </Button>
            )}
            <div
              className={`spring-group flex gap-2 ${glasses > 0 ? 'opacity-100' : 'opacity-0 pointer-events-none invisible'}`}
              style={{ visibility: glasses > 0 ? 'visible' : 'hidden' }}
            >
              <Button tone="outline" size="sm" onClick={undo} disabled={isLocked} className="flex-1">
                <Undo2 size={14} />
                Undo
              </Button>
              <Button tone="ghost" size="sm" onClick={reset} disabled={isLocked} className="flex-1">
                <RotateCcw size={14} />
                Reset
              </Button>
            </div>
          </div>
        </div>

        {/* ANALYTICS CARD */}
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

      </main>
    </div>
  );
};
