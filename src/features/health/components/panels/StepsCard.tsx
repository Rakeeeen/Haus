import React from 'react';
import type { StepOffer } from '@/domain/health/stepGoal';
import { count } from '@/domain/health/words';
import { Button } from '@/ui/Button';
import { tr } from '@/lib/i18n';

/** The next step goal, when the week says it is time to move it. */
export const StepsCard: React.FC<{ offer: StepOffer; onTake: (goal: number) => void }> = ({ offer, onTake }) => (
  <section className="card !p-4 sm:!p-8 flex flex-col gap-4">
    <h3 className="text-[20px] font-bold">{tr(offer.way === 'up' ? 'You met your steps: raise them a little' : 'Your step goal is far off: bring it within reach')}</h3>
    <Button tone="ink" className="self-start" onClick={() => onTake(offer.goal)}>{tr('Make it {n} steps', { n: count(offer.goal) })}</Button>
  </section>
);
