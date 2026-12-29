import React from 'react';
import { Button } from '@/ui/Button';
import { IconRotateCcw as RotateCcw, IconUndo2 as Undo2, IconPlus as Plus } from '@/ui/icons';
import { PixelCount } from '@/ui/PixelCount';
import { useMediaQuery } from '@/ui/useElementHeight';
import { tr, byLang } from '@/lib/i18n';
import { arabicCount, GLASS } from '@/domain/arabicCount';
import { WaterBowl } from '@/shared/water/WaterBowl';
import type { useWaterDay } from '@/features/water/useWaterDay';

type Day = ReturnType<typeof useWaterDay>;

/** A line of its own on a phone, with the two ways back under it. */
const MAIN = 'basis-full sm:basis-0 sm:flex-1';

/** The one thing to do now: count the day anyway on a Friday, a late glass once water is closed, else a glass. */
const MainButton: React.FC<{ day: Day }> = ({ day }) => {
  if (day.fridayLocked) {
    return <Button onClick={day.includeToday} className={`${MAIN} text-center leading-snug`}>{tr("It's Jumu'ah — count today anyway?")}</Button>;
  }
  // Twelve is the day's water: nothing more goes in.
  if (day.full) return <p className={`${MAIN} text-center font-sans-main text-base font-bold text-ink-mute`}>{tr('All {n} glasses done', { n: day.goal })}</p>;
  if (day.takesLate) {
    return (
      <Button tone="outline" onClick={day.addLateGlass} data-tip={tr('Water is closed — this counts toward the day that just ended')} className={MAIN}>
        <Plus size={16} />
        {tr('Late Glass')}
      </Button>
    );
  }
  if (day.isLocked) return null; // fasting: nothing to add until Maghrib
  return (
    <Button onClick={day.addGlass} className={MAIN}>
      <Plus size={16} />
      {tr('Add Glass')}
    </Button>
  );
};

/** Today: the bowl filling with water across the card, the count under it and what to do about it. */
export const WaterToday: React.FC<{ day: Day }> = ({ day }) => {
  const phone = useMediaQuery('(max-width: 639px)');
  const canTakeBack = day.shownGlasses > 0 && !day.isLocked;
  return (
    <div className="card !p-6 sm:!p-10 flex flex-col gap-8">
      <WaterBowl
        glasses={day.shownGlasses}
        goal={day.goal}
        label={day.isLocked ? day.closedText : byLang(`${day.shownGlasses} of ${day.goal} glasses`, `${day.shownGlasses} من ${arabicCount(day.goal, GLASS)}`)}
        className="w-full"
      />
      <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
        {day.isLocked ? (
          <p className="font-sans-main text-base font-bold text-ink-mute">{day.closedText}</p>
        ) : (
          <PixelCount value={day.shownGlasses} of={day.goal} align="center" height={phone ? 'min(18vw, 64px)' : '56px'} />
        )}
        <div className="spring-group flex flex-wrap items-center justify-center gap-2 w-full sm:w-auto sm:min-w-[440px]">
          <MainButton day={day} />
          {canTakeBack && (
            <>
              <Button tone="outline" size="sm" onClick={day.undo}>
                <Undo2 size={14} />
                {tr('Undo')}
              </Button>
              {day.canReset && (
                <Button tone="ghost" size="sm" onClick={day.reset}>
                  <RotateCcw size={14} />
                  {tr('Reset')}
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
