import React from 'react';
import { kcalOf, mealTotals } from '@/domain/health/log';
import { MEALS, type DayLog } from '@/domain/health/types';
import { GoalValue } from '@/features/health/components/panels/GoalValue';
import { count } from '@/domain/health/words';
import { MEAL_INK } from '@/features/health/mealInk';
import { mealName } from '@/features/health/mealName';
import { tr } from '@/lib/i18n';

/** The day's calories as one line, cut by meal, with the goal it fills written at its end. */
export const DayBar: React.FC<{ log: DayLog; budget: number; onBudget: (budget: number) => void }> = ({ log, budget, onBudget }) => {
  const totals = mealTotals(log);
  const whole = Math.max(budget, kcalOf(log.items));
  return (
    <div className="flex flex-col gap-3">
      <div aria-hidden className="flex h-6 gap-[2px] overflow-hidden rounded-full bg-ink/10">
        {MEALS.filter((meal) => totals[meal] > 0).map((meal) => <span key={meal} className="transition-[width] duration-700" style={{ width: `${(totals[meal] / whole) * 100}%`, background: MEAL_INK[meal] }} />)}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <dl className="flex flex-wrap gap-x-6 gap-y-2">
          {MEALS.filter((meal) => totals[meal] > 0).map((meal) => (
            <div key={meal} className="flex items-center gap-2">
              <span aria-hidden className="w-3 h-3 rounded-full" style={{ background: MEAL_INK[meal] }} />
              <dt className="text-[14px] text-ink-mute">{mealName(meal)}</dt>
              <dd className="font-mono-main text-[16px] font-black">{count(totals[meal])}</dd>
            </div>
          ))}
        </dl>
        <p className="text-[14px] text-ink-mute ms-auto">{tr('Goal')} <GoalValue value={budget} title={tr('Change your calories')} label={tr('Daily calories')} onSave={onBudget}>{count(budget)}</GoalValue></p>
      </div>
    </div>
  );
};
