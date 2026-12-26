import React from 'react';
import type { RealBurn } from '@/domain/health/energy';
import { count } from '@/domain/health/words';
import { daysSaid } from '@/features/health/format';
import { Button } from '@/ui/Button';
import { tr } from '@/lib/i18n';

const trend = (perWeek: number): string => {
  if (perWeek === 0) return tr('Your weight is holding.');
  return tr(perWeek < 0 ? 'You are losing about {n} kg a week.' : 'You are gaining about {n} kg a week.', { n: Math.abs(perWeek) });
};

/** What he still has to do before the figure can be worked out. */
const missing = (burn: Extract<RealBurn, { ready: false }>): string => [
  burn.moreDays > 0 && tr('close {days} more with “Done logging”', { days: daysSaid(burn.moreDays) }),
  burn.weighAgain && tr('weigh yourself once a month (it takes two)'),
].filter(Boolean).join(tr(' and '));

/** His burn worked out from what he ate and what the scale did, and the target that follows from it. */
export const BurnCard: React.FC<{ burn: RealBurn; budget: number; onBudget: (budget: number) => void }> = ({ burn, budget, onBudget }) => (
  <section className="card !p-4 sm:!p-8 flex flex-col gap-4">
    {burn.ready ? (
      <>
        <h3 className="text-[20px] font-bold">{tr('You really burn about {n} calories a day', { n: count(burn.burn) })}</h3>
        <p className="text-[16px] text-ink-mute">{tr('From {days} you closed and your weighings.', { days: daysSaid(burn.days) })} {trend(burn.perWeek)}</p>
        {burn.budget === budget
          ? <p className="text-[16px] font-bold">{tr('Your target already fits it: half a kilo a week.')}</p>
          : <Button tone="ink" className="self-start" onClick={() => onBudget(burn.budget)}>{tr('Make {n} my target', { n: count(burn.budget) })}</Button>}
      </>
    ) : (
      <>
        <h3 className="text-[20px] font-bold">{tr('What you really burn')}</h3>
        <p className="text-[16px] text-ink-mute">{tr('To work it out: {what}.', { what: missing(burn) })}</p>
      </>
    )}
  </section>
);
