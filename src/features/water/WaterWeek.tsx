import React from 'react';
import { arabicCount, GLASS } from '@/domain/arabicCount';
import { waterWeek, type WaterDay } from '@/domain/water';
import { tr, byLang } from '@/lib/i18n';
import { locale, isRtl } from '@/lib/lang';
import { WEEK_DAY_LETTERS } from '@/domain/growth';
import { useMediaQuery } from '@/ui/useElementHeight';
import { BowlIcon } from '@/shared/water/BowlIcon';

/** A day as a small bowl, filled as far as that day got. */
const Day: React.FC<{ day: WaterDay; goal: number; index: number; short: boolean; size: number }> = ({ day, goal, index, short, size }) => {
  const count = Math.max(0, day.glasses);
  const words = day.ahead ? tr('Not here yet') : byLang(`${count} of ${goal} glasses`, `${count} من ${arabicCount(goal, GLASS)}`);
  return (
    <li className="flex flex-col items-center gap-2 min-w-0" data-tip={words}>
      <span role="img" aria-label={words} className={`block text-ink ${day.ahead ? 'opacity-30' : ''}`}>
        <BowlIcon size={size} fillLevel={count / goal} still />
      </span>
      <span className={`font-sans-main text-lg font-black tabular-nums ${day.current ? 'text-ink' : 'text-ink-mute'} ${day.ahead ? 'invisible' : ''}`}>{count}</span>
      <span className={`font-sans-main text-sm font-bold ${day.current ? 'text-ink' : 'text-ink-mute'}`}>
        {short ? WEEK_DAY_LETTERS[index] : day.current ? tr('Today') : day.date.toLocaleDateString(locale(), { weekday: 'short' })}
      </span>
    </li>
  );
};

/** This week (Saturday to Friday): the same bowl seven times, each as full as its day. */
export const WaterWeek: React.FC<{
  history: Readonly<Record<string, number>>;
  /** The day being drunk (or just closed) and its glasses. */
  currentKey: string;
  glasses: number;
  goal: number;
}> = ({ history, currentKey, glasses, goal }) => {
  // Seven Arabic day names don't fit side by side on a phone: there each is its letter.
  const phone = useMediaQuery('(max-width: 639px)');
  const short = phone && isRtl();
  return (
    <div className="card">
      <h2 className="text-silver font-sans-main text-2xl font-black tracking-tight mb-6">{tr('The week')}</h2>
      <ul className="grid grid-cols-7 gap-2 sm:gap-6">
        {waterWeek(history, currentKey, glasses).map((day, i) => <Day key={day.key} day={day} goal={goal} index={i} short={short} size={phone ? 40 : 72} />)}
      </ul>
    </div>
  );
};
