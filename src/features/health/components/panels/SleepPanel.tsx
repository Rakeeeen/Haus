import React, { useState } from 'react';
import { useGoals } from '@/data/useHealth';
import { useBlocks } from '@/data/useBlocks';
import { usePrayer } from '@/data/usePrayer';
import { asleepOn, mainNight } from '@/domain/health/body';
import { sleepDays } from '@/domain/health/reading';
import { spoken } from '@/domain/health/words';
import type { Watch } from '@/domain/health/watch';
import { GoalValue } from '@/features/health/components/panels/GoalValue';
import { PanelHead } from '@/features/health/components/panels/PanelHead';
import { SleepHistory } from '@/features/health/components/panels/SleepHistory';
import { StagesCard } from '@/features/health/components/panels/StagesCard';
import { clock, weekdayAndDate } from '@/features/health/format';
import { EmptyLine } from '@/ui/EmptyLine';
import { tr } from '@/lib/i18n';

/** Sleep: the night just gone first (or one picked below), said and seen from the inside; then the nights before it. */
export const SleepPanel: React.FC<{ watch: Watch | null; today: string }> = ({ watch, today }) => {
  const goals = useGoals();
  const { times } = usePrayer();
  const { calendar } = useBlocks(true);
  const [picked, setPicked] = useState<string | null>(null);
  if (!watch?.nights.length) return <EmptyLine>{tr('No sleep from the watch yet')}</EmptyLine>;
  // Until he picks one: the latest night the watch has.
  const day = picked ?? sleepDays(watch, today, 14).find((each) => each.asleep > 0)?.day ?? today;
  const asleep = asleepOn(watch, day);
  const main = mainNight(watch, day);
  const gap = goals.sleep - asleep;
  const which = day === today ? tr('Last night') : weekdayAndDate(day);
  return (
    <div className="flex flex-col gap-6">
      <PanelHead
        title={asleep ? tr('{night}: you slept {time}', { night: which, time: spoken(asleep) }) : tr('{night}: no sleep from the watch', { night: which })}
        sub={<>
          {main && `${tr('From {from} to {to}', { from: clock(main.start), to: clock(main.end) })}. `}
          {asleep > 0 && (gap > 15 ? `${tr('{time} short of your goal', { time: spoken(gap) })}. ` : `${tr('You reached your goal')}. `)}
          {tr('Goal')} <GoalValue value={goals.sleep} scale={60} title={tr('Your sleep goal')} label={tr('Hours')} onSave={goals.setSleep}>{spoken(goals.sleep)}</GoalValue>
        </>}
      />
      {main && main.stages.length > 0 && <StagesCard night={main} />}
      <SleepHistory watch={watch} today={today} goal={goals.sleep} blocks={calendar.blocks} fajr={times?.Fajr} picked={day} onPick={setPicked} />
    </div>
  );
};
