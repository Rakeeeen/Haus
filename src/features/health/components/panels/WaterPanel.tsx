import React from 'react';
import { useWaterHistory } from '@/data/useHealth';
import { usePrayer } from '@/data/usePrayer';
import { useWaterTally } from '@/data/useWaterTally';
import { lastDays } from '@/domain/health/reading';
import { WATER_GOAL } from '@/domain/water';
import { PanelHead } from '@/features/health/components/panels/PanelHead';
import { ShareBar } from '@/features/health/components/panels/ShareBar';
import { DayBars } from '@/features/health/components/panels/DayBars';
import { toStored } from '@/features/health/format';
import { Button } from '@/ui/Button';
import { useNow } from '@/ui/useNow';
import { tr } from '@/lib/i18n';

/** Water: the same day as Home's, with a glass more from here, and the week behind it. */
export const WaterPanel: React.FC<{ today: string; onOpen: () => void }> = ({ today, onOpen }) => {
  const now = useNow();
  const { times } = usePrayer();
  const { phase, shown, drink } = useWaterTally('owner', times, now);
  const history = useWaterHistory();
  const week = lastDays(today, 7, (day) => (day === today ? shown : history[toStored(day)] ?? 0));
  const left = WATER_GOAL - shown;
  return (
    <div className="flex flex-col gap-6">
      <PanelHead title={tr('You drank {n} of {goal} glasses', { n: shown, goal: WATER_GOAL })} sub={left > 0 ? tr('{n} to go today', { n: left }) : tr('Today’s water is done')}>
        <Button tone="ghost" onClick={onOpen}>{tr('Water’s page')}</Button>
        <Button tone="ink" disabled={!phase.open || shown >= WATER_GOAL} onClick={() => drink(tr('A glass of water'))}>{tr('Add a glass')}</Button>
      </PanelHead>
      <ShareBar share={shown / WATER_GOAL} />
      <section className="card !p-4 sm:!p-8 flex flex-col gap-6">
        <h3 className="text-[20px] font-bold">{tr('This week')}</h3>
        <DayBars today={today} days={week.map(({ day, value }) => ({ day, value, good: value >= WATER_GOAL }))} goal={WATER_GOAL} goalName={tr('Goal {n}', { n: WATER_GOAL })} />
      </section>
    </div>
  );
};
