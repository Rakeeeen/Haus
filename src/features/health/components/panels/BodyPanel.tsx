import React, { useState } from 'react';
import { useBodyRecords, useGoals } from '@/data/useHealth';
import { InBodyUpload } from '@/features/health/components/panels/InBodyUpload';
import type { Verdict as Value } from '@/domain/health/reading';
import { GoalModal } from '@/features/health/components/panels/GoalModal';
import { GoalValue } from '@/features/health/components/panels/GoalValue';
import { PanelHead } from '@/features/health/components/panels/PanelHead';
import { WaistCard } from '@/features/health/components/panels/WaistCard';
import { fajrDay } from '@/domain/bodyDay';
import { dateKey } from '@/domain/health/log';
import { usePrayer } from '@/data/usePrayer';
import { count } from '@/domain/health/words';
import { Verdict } from '@/features/health/components/panels/Verdict';
import { WeightChart } from '@/features/health/components/panels/WeightChart';
import { monthAndYear } from '@/features/health/format';
import { Button } from '@/ui/Button';
import { EmptyLine } from '@/ui/EmptyLine';
import { tr } from '@/lib/i18n';

/** What InBody calls usual for a young man: body fat up to a fifth, visceral fat under ten. */
const FAT_TOP = 20;
const VISCERAL_TOP = 10;

const Reading: React.FC<{ name: string; value: string; usual?: string; verdict?: Value }> = ({ name, value, usual, verdict }) => (
  <li className="flex flex-wrap items-center gap-x-6 gap-y-1 py-4">
    <div className="flex-1 min-w-40">
      <p className="text-[16px] font-bold">{name}</p>
      {usual && <p className="text-[14px] text-ink-mute">{usual}</p>}
    </div>
    <p className="font-mono-main text-2xl font-black whitespace-nowrap">{value}</p>
    <div className="w-20 text-start">{verdict && <Verdict value={verdict} />}</div>
  </li>
);

/** What he eats a day, said beside what he weighs toward, and changed where it is said. */
const Eating: React.FC<{ budget: number; onSave: (budget: number) => void }> = ({ budget, onSave }) => (
  <>
    {tr('Eating')}{' '}
    <GoalValue value={budget} title={tr('Change your calories')} label={tr('Daily calories')} onSave={onSave}>{tr('{n} calories a day', { n: count(budget) })}</GoalValue>
  </>
);

/** The body over time: where the weight stands against the goal, its line, and the last InBody read in words. */
export const BodyPanel: React.FC = () => {
  const { weights, inbody, waists, addInBody, addWeight, addWaist, heightCm } = useBodyRecords();
  const goals = useGoals();
  const [weighing, setWeighing] = useState(false);
  const goal = goals.weight;
  const latest = weights[weights.length - 1];
  const today = dateKey(fajrDay(usePrayer().times));
  const weigh = (
    <>
      <Button tone="outline" onClick={() => setWeighing(true)}>{tr('Write today’s weight')}</Button>
      <GoalModal isOpen={weighing} title={tr('Your weight today')} label={tr('kg')} current={latest?.date === today ? latest.kg : undefined} onClose={() => setWeighing(false)} onSave={(kg) => addWeight(today, kg)} />
    </>
  );
  const eating = <Eating budget={goals.budget} onSave={goals.setBudget} />;
  if (!latest) return <div className="flex flex-col items-center gap-4"><EmptyLine>{tr('No weight recorded yet')}</EmptyLine><p className="text-[16px] text-ink-mute">{eating}</p>{weigh}<InBodyUpload known={{ heightCm }} onSave={addInBody} /></div>;
  const lowest = weights.reduce((low, w) => (w.kg < low.kg ? w : low));
  const scan = inbody[inbody.length - 1];
  const up = Math.round((latest.kg - lowest.kg) * 10) / 10;
  return (
    <div className="flex flex-col gap-6">
      <PanelHead title={tr('You weigh {kg} kg', { kg: latest.kg })} sub={<>
        {goal ? `${tr('{kg} to your goal', { kg: Math.round((latest.kg - goal) * 10) / 10 })} ` : ''}
        <GoalValue value={goal} title={tr('Your weight goal')} label={tr('kg')} onSave={goals.setWeight}>{goal ? tr('{kg} kg', { kg: goal }) : tr('Set a goal')}</GoalValue>
        {' · '}{eating}
        {up > 0 && ` · ${tr('{kg} above your lightest, {month}', { kg: up, month: monthAndYear(lowest.date) })}`}
      </>}>
        {weigh}
        <InBodyUpload known={{ heightCm, kg: latest.kg }} onSave={addInBody} />
      </PanelHead>
      <section className="card !p-4 sm:!p-8"><WeightChart weights={weights} goal={goal} /></section>
      <WaistCard waists={waists} heightCm={heightCm} onSave={(cm) => addWaist(today, cm)} />
      {scan && (
        <section className="card !p-4 sm:!p-8 flex flex-col gap-2">
          <h3 className="text-[20px] font-bold">{tr('InBody, {month}', { month: monthAndYear(scan.date) })}</h3>
          <ul className="divide-y divide-ink/10">
            {scan.fatPercent && <Reading name={tr('Body fat')} value={`${scan.fatPercent}%`} usual={tr('Usual: up to 20%')} verdict={scan.fatPercent > FAT_TOP ? 'high' : 'ok'} />}
            {scan.visceral && <Reading name={tr('Fat round the organs')} value={String(scan.visceral)} usual={tr('Usual: under 10')} verdict={scan.visceral >= VISCERAL_TOP ? 'high' : 'ok'} />}
            {scan.muscleKg && <Reading name={tr('Muscle')} value={tr('{kg} kg', { kg: scan.muscleKg })} />}
            <Reading name={tr('Weight that day')} value={tr('{kg} kg', { kg: scan.kg })} />
          </ul>
        </section>
      )}
    </div>
  );
};
