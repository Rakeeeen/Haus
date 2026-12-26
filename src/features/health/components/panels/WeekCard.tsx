import React from 'react';
import type { Habit, HabitWeek } from '@/domain/health/week';
import { count, spoken } from '@/domain/health/words';
import { ShareBar } from '@/features/health/components/panels/ShareBar';
import { tr } from '@/lib/i18n';

const NAMES: Record<Habit, () => string> = {
  log: () => tr('Writing your food'), food: () => tr('Days within your calories'), sleep: () => tr('Sleep a night'),
  steps: () => tr('Steps a day'), water: () => tr('Glasses a day'),
};
const CHANGE: Record<Habit, () => string> = {
  log: () => tr('write every day, even a heavy one'), food: () => tr('keep within your calories'), sleep: () => tr('be in bed on time'),
  steps: () => tr('add a short walk every day'), water: () => tr('drink when Haus reminds you'),
};

const said = ({ habit, value, days }: HabitWeek): string => {
  if (habit === 'log') return tr('{n} of 7', { n: value });
  if (habit === 'food') return tr('{n} of {m}', { n: value, m: days });
  return habit === 'sleep' ? spoken(value) : count(value);
};

/** The seven days before today, and the one thing to change in the next seven. */
export const WeekCard: React.FC<{ habits: HabitWeek[]; focus: Habit | null }> = ({ habits, focus }) => (
  <section className="card !p-4 sm:!p-8 flex flex-col gap-6">
    <h3 className="text-[20px] font-bold">{tr('The last seven days')}</h3>
    <ul className="flex flex-col gap-4">
      {habits.map((habit) => (
        <li key={habit.habit} className="flex flex-col gap-2">
          <span className="flex items-baseline justify-between gap-4">
            <span className={`text-[16px] ${habit.habit === focus ? 'font-bold' : ''}`}>{NAMES[habit.habit]()}</span>
            <span className="font-mono-main text-[18px] font-black whitespace-nowrap">{said(habit)}</span>
          </span>
          <ShareBar share={habit.share} />
        </li>
      ))}
    </ul>
    <p className="text-[18px] font-bold">{focus ? tr('One thing for next week: {what}.', { what: CHANGE[focus]() }) : tr('A good week: carry on as you are.')}</p>
  </section>
);
