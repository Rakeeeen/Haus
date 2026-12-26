import React from 'react';
import { dateKey } from '@/domain/health/log';
import type { Workout } from '@/domain/health/watch';
import { count } from '@/domain/health/words';
import { workoutName } from '@/domain/health/workouts';
import { clock, weekdayAndDate } from '@/features/health/format';
import { tr } from '@/lib/i18n';

const SHOWN = 5;

const figures = (w: Workout): string => [
  tr('{n} minutes', { n: count(w.minutes) }),
  w.metres ? tr('{n} km', { n: (w.metres / 1000).toFixed(1) }) : '',
  w.kcal ? tr('{n} kcal', { n: count(w.kcal) }) : '',
].filter(Boolean).join(' · ');

/** His latest walks and workouts, as the watch counted them. */
export const WorkoutsCard: React.FC<{ workouts: Workout[] }> = ({ workouts }) => (
  <section className="card !p-4 sm:!p-8 flex flex-col gap-2">
    <h3 className="text-[20px] font-bold">{tr('Your workouts')}</h3>
    <ul className="divide-y divide-ink/10">
      {workouts.slice(0, SHOWN).map((w) => (
        <li key={w.start} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4">
          <span className="text-[16px] font-bold">{workoutName(w)} <span className="font-normal text-[14px] text-ink-mute">{weekdayAndDate(dateKey(new Date(w.start)))} · {clock(w.start)}</span></span>
          <span className="text-[14px] text-ink-mute">{figures(w)}</span>
        </li>
      ))}
    </ul>
  </section>
);
