import React from 'react';
import { useHealthDay } from '@/data/useHealth';
import { fatGrams } from '@/domain/health/body';
import { closedGap } from '@/domain/health/reading';
import { dayOf, kcalOf } from '@/domain/health/log';
import type { Watch } from '@/domain/health/watch';
import { count } from '@/domain/health/words';
import { clock, daysSaid } from '@/features/health/format';
import { tr } from '@/lib/i18n';

/** What the day's burning and eating come to on the scale: the figure that says it was worth it. */
export const LossCard: React.FC<{ watch: Watch | null; today: string }> = ({ watch, today }) => {
  const health = useHealthDay(today, today);
  const eatenOn = (day: string) => kcalOf(dayOf(health.months.find((month) => month[day]) ?? {}, day).items);
  const eaten = eatenOn(today);
  const burnt = watch?.days[today]?.burn ?? 0;
  if (!burnt) return null;
  const grams = fatGrams(burnt, eaten);
  const week = closedGap(watch, health.done, today, eatenOn);
  return (
    <section className="card !p-4 sm:!p-8 flex flex-wrap items-center gap-x-12 gap-y-6">
      {eaten > 0 ? (
        <div className="flex items-center gap-4">
          <span className={`font-mono-main text-6xl font-black leading-none numeral-box ${grams > 0 ? 'text-sepia-mark' : 'text-rust'}`}>{count(Math.abs(grams))}</span>
          <span className="flex flex-col gap-2">
            <span className="text-[20px] font-bold leading-none">{tr(grams > 0 ? 'grams of fat off today, roughly' : 'grams of fat on today, roughly')}</span>
            <span className="text-[14px] leading-none text-ink-mute">{tr('The watch counts {burn} burnt by {time}; you wrote {ate} eaten', { burn: count(burnt), time: clock(watch!.readAt), ate: count(eaten) })}</span>
          </span>
        </div>
      ) : <p className="text-[18px] font-bold">{tr('Write what you eat to see what today takes off.')}</p>}
      {week.days > 0 && <p className="text-[16px] text-ink-mute">{tr(week.grams > 0 ? 'Closed this week: {days}, about {g} grams lost' : 'Closed this week: {days}, about {g} grams gained', { days: daysSaid(week.days), g: count(Math.abs(week.grams)) })}</p>}
    </section>
  );
};
