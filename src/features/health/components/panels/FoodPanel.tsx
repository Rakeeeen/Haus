import React, { useRef, useState } from 'react';
import type { FoodDayNow } from '@/data/useFoodDay';
import { useFasting } from '@/data/useWaterTally';
import { fastedOn } from '@/domain/health/foodDay';
import { kcalOf, mealItems, mealsShown, shiftDay } from '@/domain/health/log';
import { MEALS, type Meal } from '@/domain/health/types';
import { FoodDayNote } from '@/features/health/components/panels/FoodDayNote';
import { FastingDays } from '@/shared/fasting/FastingDays';
import { AddPanel } from '@/features/health/components/panels/AddPanel';
import { DayBar } from '@/features/health/components/panels/DayBar';
import { DayArrows } from '@/features/health/components/panels/DayArrows';
import { MealRow } from '@/features/health/components/panels/MealRow';
import { MealCard } from '@/features/health/components/panels/MealCard';
import { PanelHead } from '@/features/health/components/panels/PanelHead';
import { count } from '@/domain/health/words';
import { daysSaid } from '@/features/health/format';
import { mealName } from '@/features/health/mealName';
import { useHealthActions } from '@/features/health/useHealthActions';
import { AppModal } from '@/ui/AppModal';
import { Button } from '@/ui/Button';
import { useArrowKeys } from '@/ui/useArrowKeys';
import { useMediaQuery } from '@/ui/useElementHeight';
import { tr } from '@/lib/i18n';

/** Food: what is left, the day in one line, a card to each meal, and adding under them (on a phone, in a sheet). */
export const FoodPanel = React.memo<{ food: FoodDayNow }>(({ food }) => {
  const today = food.key;
  // null follows the food day, so the panel rolls over with it; a day turned to stays.
  const [picked, setPicked] = useState<string | null>(null);
  const day = picked ?? today;
  const health = useHealthActions(day, today);
  const [chosen, setMeal] = useState<Meal | null>(null);
  const [fastingOpen, setFastingOpen] = useState(false);
  const [fasting] = useFasting();
  const meals = mealsShown(health.log, fastedOn(fasting, day), fastedOn(fasting, shiftDay(day, 1)));
  // A fast said for tomorrow opens tomorrow too, so its suhoor can be written ahead.
  const fallback: Meal = meals.includes(food.meal) ? food.meal : 'breakfast';
  const meal = chosen && meals.includes(chosen) ? chosen : fallback;
  const last = fastedOn(fasting, shiftDay(today, 1)) ? shiftDay(today, 1) : today;
  const [sheet, setSheet] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const adder = useRef<HTMLElement>(null);
  const beside = useMediaQuery('(min-width: 768px)');
  const left = health.budget - kcalOf(health.log.items);
  /** A day back or on; landing on the food day is following it again. */
  const turn = (by: number) => { const next = shiftDay(day, by); setPicked(next === today ? null : next); };
  useArrowKeys(() => turn(-1), () => { if (day < last) turn(1); });

  const addTo = (to: Meal) => {
    setMeal(to);
    if (!beside) { setSheet(true); return; }
    search.current?.focus({ preventScroll: true });
    adder.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  const panel = <AddPanel inSheet={!beside} meals={meals} meal={meal} onMeal={setMeal} foods={health.foods} months={health.months} newId={health.newId} onAdd={health.add} onSaveFood={health.keepFood} onRemoveFood={health.dropFood} search={search} />;

  return (
    <div className="flex flex-col gap-6">
      <PanelHead title={tr(left < 0 ? 'You are {n} calories over' : 'You have {n} calories left', { n: count(Math.abs(left)) })}
        lead={<DayArrows canOn={day < last} onBack={() => turn(-1)} onOn={() => turn(1)} />}
        sub={day === today && !food.fasting ? <FoodDayNote beforeFajr={food.beforeFajr} /> : undefined}>
        {day !== today && <Button tone="ghost" size="sm" onClick={() => setPicked(null)}>{tr('Back to today')}</Button>}
        {health.streak > 0 && <span className="text-[14px] text-ink-mute whitespace-nowrap">{tr('{days} in a row', { days: daysSaid(health.streak) })}</span>}
        <Button tone="outline" size="sm" onClick={() => setFastingOpen(true)}>{tr('Fasting')}</Button>
        <Button tone={health.closed ? 'primary' : 'ink'} size="sm" aria-pressed={health.closed} onClick={health.toggleDone} data-tip={health.closed ? tr('Open the day again') : undefined}>
          {health.closed ? tr('Day closed') : tr('Done logging')}
        </Button>
      </PanelHead>
      <DayBar log={health.log} budget={health.budget} />
      <MealRow slots={MEALS.map((each) => {
        const shown = meals.includes(each);
        return {
          key: each, shown,
          card: <MealCard day={day} meal={each} items={mealItems(health.log, each)} canCopy={shown && mealItems(health.yesterday, each).length > 0}
            usual={shown ? health.usual(each) : []} onAdd={() => addTo(each)} onCopy={() => health.copy(each)} onUsual={() => health.addUsual(each)} onChange={health.change} onRemove={health.remove} />,
        };
      })} />
      {beside && (
        <section ref={adder} className="card !p-4 sm:!p-8 flex flex-col gap-4">
          <h3 className="text-[20px] font-bold">{tr('Add to {meal}', { meal: mealName(meal) })}</h3>
          {panel}
        </section>
      )}
      <AppModal isOpen={fastingOpen} onClose={() => setFastingOpen(false)} title={tr('Fasting')} maxWidth="max-w-md"><FastingDays /></AppModal>
      {!beside && <AppModal isOpen={sheet} onClose={() => setSheet(false)} title={tr('Add to {meal}', { meal: mealName(meal) })} maxWidth="max-w-md" tallest="40rem">{panel}</AppModal>}
    </div>
  );
});
FoodPanel.displayName = 'FoodPanel';
