import React from 'react';
import { waistLimit } from '@/domain/health/body';
import { GoalValue } from '@/features/health/components/panels/GoalValue';
import { Verdict } from '@/features/health/components/panels/Verdict';
import type { Waist } from '@/data/useHealth';
import { tr } from '@/lib/i18n';

/**
 * His waist, which says more about the fat that matters than the scale does: under half of his height is the line to be on
 * the right side of. Pressed, the figure takes the new measurement.
 */
export const WaistCard: React.FC<{ waists: Waist[]; heightCm: number | undefined; onSave: (cm: number) => void }> = ({ waists, heightCm, onSave }) => {
  const latest = waists[waists.length - 1];
  const change = latest ? Math.round((latest.cm - waists[0].cm) * 10) / 10 : 0;
  const limit = heightCm ? waistLimit(heightCm) : undefined;
  return (
    <section className="card !p-4 sm:!p-8 flex flex-wrap items-center gap-x-6 gap-y-3">
      <div className="flex-1 min-w-40 flex flex-col gap-2">
        <h3 className="text-[20px] font-bold">{tr('Waist')}</h3>
        <p className="text-[14px] text-ink-mute">
          {limit ? tr('Healthy: under {n} cm for your height.', { n: limit }) : tr('Measure at the navel, breathing out.')}
          {change !== 0 && ` ${tr(change < 0 ? '{n} cm less than the first time.' : '{n} cm more than the first time.', { n: Math.abs(change) })}`}
        </p>
      </div>
      <p className="font-mono-main text-2xl font-black whitespace-nowrap">
        <GoalValue value={latest?.cm} title={tr('Your waist today')} label={tr('cm, at the navel')} onSave={onSave}>{latest ? tr('{n} cm', { n: latest.cm }) : tr('Measure it')}</GoalValue>
      </p>
      {latest && limit && <Verdict value={latest.cm >= limit ? 'high' : 'ok'} />}
    </section>
  );
};
