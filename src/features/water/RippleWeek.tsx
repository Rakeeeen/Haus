import React from 'react';
import { arabicCount, GLASS } from '@/domain/arabicCount';
import { waterWeek, WATER_GOAL, type WaterDay } from '@/domain/water';
import { ringPlace } from '@/domain/waterPool';
import { ICON_STROKE_WIDTH } from '@/ui/icons';
import { tr, byLang } from '@/lib/i18n';
import { locale, isRtl } from '@/lib/lang';
import { WEEK_DAY_LETTERS } from '@/domain/growth';
import { useMediaQuery } from '@/ui/useElementHeight';

/** A day as a small still pool: its rings where the big pool left them. */
const DayPool: React.FC<{ day: WaterDay; index: number; short: boolean }> = ({ day, index, short }) => {
  const count = Math.max(0, day.glasses);
  const words = day.ahead ? tr('Not here yet') : byLang(`${count} of ${WATER_GOAL} glasses`, `${count} من ${arabicCount(WATER_GOAL, GLASS)}`);
  return (
    <li className="flex flex-col items-center gap-3 min-w-0">
      <span role="img" aria-label={words} data-tip={words} className={`block w-full max-w-[88px] text-ink ${day.current ? '' : day.ahead ? 'opacity-30' : 'opacity-70'}`}>
        <svg viewBox="-50 -50 100 100" className="block w-full h-auto" aria-hidden="true">
          <circle r={48} fill="var(--pool-water)" />
          {Array.from({ length: count }, (_, i) => (
            <circle key={i} r={ringPlace(i, count, WATER_GOAL) * 48} fill="none" stroke="currentColor" strokeWidth={ICON_STROKE_WIDTH * 0.6} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
      </span>
      <span className={`font-sans-main text-sm font-bold ${day.current ? 'text-ink' : 'text-ink-mute'}`}>
        {short ? WEEK_DAY_LETTERS[index] : day.current ? tr('Today') : day.date.toLocaleDateString(locale(), { weekday: 'short' })}
      </span>
    </li>
  );
};

/** This week (Saturday to Friday) as seven small pools: each day's rings, today's in full. */
export const RippleWeek: React.FC<{
  history: Readonly<Record<string, number>>;
  /** The day being drunk (or just closed) and its glasses. */
  currentKey: string;
  glasses: number;
}> = ({ history, currentKey, glasses }) => {
  // Seven Arabic day names don't fit side by side on a phone: there each is its letter.
  const short = useMediaQuery('(max-width: 639px)') && isRtl();
  return (
  <div className="card">
    <h2 className="text-silver font-sans-main text-2xl font-black tracking-tight mb-6">{tr('The week')}</h2>
    <ul className="grid grid-cols-7 gap-2 sm:gap-4">
      {waterWeek(history, currentKey, glasses).map((day, i) => <DayPool key={day.key} day={day} index={i} short={short} />)}
    </ul>
  </div>
  );
};
