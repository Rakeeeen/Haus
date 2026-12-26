import React, { useRef, useState } from 'react';
import { kcalOf, mealAt, mealItems } from '@/domain/health/log';
import { MEALS, type Meal } from '@/domain/health/types';
import { AddPanel } from '@/features/health/components/panels/AddPanel';
import { DayBar } from '@/features/health/components/panels/DayBar';
import { DayNav } from '@/features/health/components/panels/DayNav';
import { MealCard } from '@/features/health/components/panels/MealCard';
import { PanelHead } from '@/features/health/components/panels/PanelHead';
import { count } from '@/domain/health/words';
import { daysSaid } from '@/features/health/format';
import { mealName } from '@/features/health/mealName';
import { useHealthActions } from '@/features/health/useHealthActions';
import { AppModal } from '@/ui/AppModal';
import { Button } from '@/ui/Button';
import { useMediaQuery } from '@/ui/useElementHeight';
import { tr } from '@/lib/i18n';

/** Food: what is left, the day in one line, a card to each meal, and adding under them (on a phone, in a sheet). */
export const FoodPanel = React.memo<{ today: string }>(({ today }) => {
  // null follows today, so the panel rolls over with it; a day turned to stays.
  const [picked, setPicked] = useState<string | null>(null);
  const day = picked ?? today;
  const health = useHealthActions(day, today);
  const [meal, setMeal] = useState<Meal>(() => mealAt(new Date()));
  const [sheet, setSheet] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const adder = useRef<HTMLElement>(null);
  const beside = useMediaQuery('(min-width: 768px)');
  const left = health.budget - kcalOf(health.log.items);

  const addTo = (to: Meal) => {
    setMeal(to);
    if (!beside) { setSheet(true); return; }
    search.current?.focus({ preventScroll: true });
    adder.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  const panel = <AddPanel inSheet={!beside} meal={meal} onMeal={setMeal} foods={health.foods} months={health.months} newId={health.newId} onAdd={health.add} onSaveFood={health.keepFood} onRemoveFood={health.dropFood} search={search} />;

  return (
    <div className="flex flex-col gap-6">
      <PanelHead title={tr(left < 0 ? 'You are {n} calories over' : 'You have {n} calories left', { n: count(Math.abs(left)) })}>
        <DayNav day={day} today={today} onDay={(next) => setPicked(next >= today ? null : next)} />
        {health.streak > 0 && <span className="text-[14px] text-ink-mute whitespace-nowrap">{tr('{days} in a row', { days: daysSaid(health.streak) })}</span>}
        <Button tone={health.closed ? 'primary' : 'ink'} aria-pressed={health.closed} onClick={health.toggleDone} data-tip={health.closed ? tr('Open the day again') : undefined}>
          {health.closed ? tr('Day closed') : tr('Done logging')}
        </Button>
      </PanelHead>
      <DayBar log={health.log} budget={health.budget} onBudget={health.setBudget} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {MEALS.map((each) => (
          <MealCard key={each} meal={each} items={mealItems(health.log, each)} canCopy={mealItems(health.yesterday, each).length > 0}
            usual={health.usual(each)} onAdd={() => addTo(each)} onCopy={() => health.copy(each)} onUsual={() => health.addUsual(each)} onChange={health.change} onRemove={health.remove} />
        ))}
      </div>
      {beside && (
        <section ref={adder} className="card !p-4 sm:!p-8 flex flex-col gap-4">
          <h3 className="text-[20px] font-bold">{tr('Add to {meal}', { meal: mealName(meal) })}</h3>
          {panel}
        </section>
      )}
      {!beside && <AppModal isOpen={sheet} onClose={() => setSheet(false)} title={tr('Add to {meal}', { meal: mealName(meal) })} maxWidth="max-w-md" tallest="40rem">{panel}</AppModal>}
    </div>
  );
});
FoodPanel.displayName = 'FoodPanel';
