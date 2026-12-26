import React from 'react';
import { useGoals } from '@/data/useHealth';
import { lastDays, walkMinutes } from '@/domain/health/reading';
import type { Watch } from '@/domain/health/watch';
import { GoalValue } from '@/features/health/components/panels/GoalValue';
import { LossCard } from '@/features/health/components/panels/LossCard';
import { PanelHead } from '@/features/health/components/panels/PanelHead';
import { ShareBar } from '@/features/health/components/panels/ShareBar';
import { DayBars } from '@/features/health/components/panels/DayBars';
import { WorkoutsCard } from '@/features/health/components/panels/WorkoutsCard';
import { count } from '@/domain/health/words';
import { EmptyLine } from '@/ui/EmptyLine';
import { tr } from '@/lib/i18n';

const mean = (values: number[]): number => (values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0);

/** Movement: today's steps against his goal and what is left of it on foot, what that takes off, and the week. */
export const MovePanel: React.FC<{ watch: Watch | null; today: string }> = ({ watch, today }) => {
  const goals = useGoals();
  if (!watch || !Object.keys(watch.days).length) return <EmptyLine>{tr('No steps from the watch yet')}</EmptyLine>;
  const week = lastDays(today, 7, (day) => watch.days[day]?.steps ?? 0);
  const steps = watch.days[today]?.steps ?? 0;
  const average = mean(week.slice(0, -1).map((d) => d.value).filter(Boolean));
  const left = goals.steps - steps;
  return (
    <div className="flex flex-col gap-6">
      <PanelHead title={tr('You walked {n} steps today', { n: count(steps) })}
        sub={<>
          {left > 0 ? tr('{n} to go, about {m} minutes of walking', { n: count(left), m: walkMinutes(left) }) : tr('Today’s walking is done')}
          {' · '}{tr('Goal')} <GoalValue value={goals.steps} title={tr('Your step goal')} label={tr('Steps a day')} onSave={goals.setSteps}>{count(goals.steps)}</GoalValue>
        </>} />
      <ShareBar share={steps / goals.steps} />
      <LossCard watch={watch} today={today} />
      <section className="card !p-4 sm:!p-8 flex flex-col gap-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[20px] font-bold">{tr('This week')}</h3>
          {average > 0 && <p className="text-[14px] text-ink-mute">{tr('{n} steps a day on average', { n: count(average) })}</p>}
        </div>
        <DayBars today={today} days={week.map(({ day, value }) => ({ day, value, good: value >= goals.steps }))} goal={goals.steps} goalName={tr('Goal {n}', { n: count(goals.steps) })} />
      </section>
      {!!watch.workouts?.length && <WorkoutsCard workouts={watch.workouts} />}
    </div>
  );
};
