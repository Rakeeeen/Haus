import { PageFrame } from '@/ui/PageFrame';
import { pushUndo, valueStep } from '@/lib/undoStack';
import React, { useState } from 'react';
import { Button } from '@/ui/Button';
import { NAME } from '@/constants/brand';
import { useFirebaseSync } from '@/data/useFirebaseSync';
import { usePrayer } from '@/data/usePrayer';
import { currentDayRole } from '@/data/dataScope';
import { useFridayGate } from '@/data/useFridayGate';
import {
  IconRotateCcw as RotateCcw, IconUndo2 as Undo2, IconPlus as Plus,
} from '@/ui/icons';
import { isWaterClosedFor, closedWaterDayKey } from '@/domain/dayRules';
import { applyLateGlass, WATER_GOAL } from '@/domain/water';
import { PixelCount } from '@/ui/PixelCount';
import { useMediaQuery } from '@/ui/useElementHeight';
import { PageHeader } from '@/ui/PageHeader';
import { RippleWeek } from '@/features/water/RippleWeek';
import { WaterPool } from '@/shared/water/WaterPool';
import { WaterAnalytics } from '@/features/water/WaterAnalytics';
import { Tabs } from '@/ui/Tabs';
import { tr, byLang } from '@/lib/i18n';
import { arabicCount, GLASS } from '@/domain/arabicCount';

interface WaterProps {
  navigate: (to: string) => void;
}

const PAGE_TABS = [{ value: 'water', label: tr('Water') }, { value: 'analytics', label: tr('Analytics') }] as const;

export const Water: React.FC<WaterProps> = ({ navigate }) => {
  const [glasses, setGlasses] = useFirebaseSync<number>('hydration_glasses', 0);
  const [history, setHistory] = useFirebaseSync<Record<string, number>>('hydration_history', {});
  const [lastResetDate] = useFirebaseSync<string>('system_last_reset_date', '');
  const goal = WATER_GOAL;
  const [tab, setTab] = useState<'water' | 'analytics'>('water');
  const phone = useMediaQuery('(max-width: 639px)');

  React.useEffect(() => {
    document.title = `${NAME} — ${tr('Water')}`;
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
    setGlasses((g) => g + 1);
    pushUndo({ label: tr('A glass of water'), undo: valueStep(setGlasses, before + 1, before) });
  };

  // A glass drunk while water is closed still belongs to the day that just closed out.
  const closedDayKey = closedWaterDayKey(role, times, now);
  // While water is closed the live counter is zeroed and the day's tally sits in history.
  const shownGlasses = isLocked ? glasses + (history[closedDayKey] || 0) : glasses;
  const addLateGlass = () => {
    if (!isLocked || fridayLocked) return;
    const next = applyLateGlass({ glasses, history }, lastResetDate, closedDayKey);
    const before = { glasses, history };
    if (next.glasses !== glasses) setGlasses((g) => g + 1);
    else setHistory((h) => ({ ...h, [closedDayKey]: (h[closedDayKey] || 0) + 1 }));
    pushUndo({ label: tr('A late glass of water'), undo: valueStep((v: typeof before) => { setGlasses(v.glasses); setHistory(v.history); }, next, before) });
  };

  const reset = () => {
    if (isLocked) return;
    const before = glasses;
    setGlasses(0);
    if (before > 0) pushUndo({ label: tr('Reset the glasses'), undo: valueStep(setGlasses, 0, before) });
  };

  const undo = () => {
    if (isLocked) return;
    if (glasses <= 0) return;
    const before = glasses;
    setGlasses((g) => Math.max(0, g - 1));
    pushUndo({ label: tr('Removed a glass'), undo: valueStep(setGlasses, before - 1, before) });
  };

  return (
    <PageFrame>

      <PageHeader
        crumbs={[{ label: tr('Home'), to: 'home' }, { label: tr('Water') }]}
        title={tr('Water')}
        navigate={navigate}
        aside={<Tabs layoutId="waterTab" ruled value={tab} onChange={setTab} options={PAGE_TABS} className="md:mb-1" />}
      />

      {/* MAIN CONTENT */}
      <main className="w-full max-w-[1000px] mx-auto flex flex-col gap-6">

        {tab === 'water' && (<>
        {/* The pool: the day's glasses as rings in water, and what to do about it beside it. */}
        <div className="card !p-6 sm:!p-10 flex flex-col md:flex-row items-center gap-8 md:gap-12">
          <WaterPool
            glasses={shownGlasses}
            goal={goal}
            night={isLocked}
            label={isLocked ? tr('Water closed until Fajr') : byLang(`${shownGlasses} of ${goal} glasses`, `${shownGlasses} من ${arabicCount(goal, GLASS)}`)}
            className="shrink-0"
            style={{ width: phone ? 'min(62vw, 264px)' : 'clamp(220px, 24vw, 300px)' }}
          />

          {/* The count stands centred over the buttons: one stack, centred in the room beside the pool. */}
          <div className="flex-1 flex flex-col gap-6 items-center min-w-[200px]">
            {isLocked ? (
              <p className="font-sans-main text-base font-bold text-ink-mute">{tr('Water closed until Fajr')}</p>
            ) : (
              <PixelCount value={shownGlasses} of={goal} align="center" height={phone ? 'min(18vw, 72px)' : 'clamp(48px, 5vw, 64px)'} />
            )}
            <div className="flex flex-col gap-3 w-full max-w-[260px]">
              {fridayLocked ? (
                <Button onClick={includeToday} className="w-full text-center leading-snug">
                  {tr("It's Jumu'ah — count today anyway?")}
                </Button>
              ) : isLocked ? (
                <Button
                  tone="outline"
                  onClick={addLateGlass}
                  data-tip={tr('Water is closed — this counts toward the day that just ended')}
                  className="w-full"
                >
                  <Plus size={16} />
                  {tr('Late Glass')}
                </Button>
              ) : (
                <Button onClick={addGlass} className="w-full">
                  <Plus size={16} />
                  {tr('Add Glass')}
                </Button>
              )}
              <div
                className={`spring-group flex gap-2 ${glasses > 0 && !isLocked ? 'opacity-100' : 'opacity-0 pointer-events-none invisible'}`}
                style={{ visibility: glasses > 0 && !isLocked ? 'visible' : 'hidden' }}
              >
                <Button tone="outline" size="sm" onClick={undo} disabled={isLocked} className="flex-1">
                  <Undo2 size={14} />
                  {tr('Undo')}
                </Button>
                <Button tone="ghost" size="sm" onClick={reset} disabled={isLocked} className="flex-1">
                  <RotateCcw size={14} />
                  {tr('Reset')}
                </Button>
              </div>
            </div>
          </div>
        </div>

        <RippleWeek history={history} currentKey={isLocked ? closedDayKey : now.toDateString()} glasses={shownGlasses} />
        </>)}
        {tab === 'analytics' && <WaterAnalytics history={history} glasses={glasses} goal={goal} />}

      </main>
    </PageFrame>
  );
};
