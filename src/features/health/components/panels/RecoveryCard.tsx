import React from 'react';
import type { Recovery } from '@/domain/health/recovery';
import { tr } from '@/lib/i18n';

const SAID: Record<Recovery['level'], () => string> = {
  tired: () => tr('Your body is still tired today'),
  usual: () => tr('Your body is as usual today'),
  fresh: () => tr('Your body is well rested today'),
};

const Figure: React.FC<{ name: string; value?: number | string; usual?: number }> = ({ name, value, usual }) => (value === undefined ? null : (
  <div className="flex flex-col gap-1">
    <span className="text-[14px] text-ink-mute">{name}</span>
    <span className="font-mono-main text-3xl font-black leading-none">{value}</span>
    {usual !== undefined && <span className="text-[14px] text-ink-mute">{tr('usually {n}', { n: usual })}</span>}
  </div>
));

/** How he came through the night, against his own month. */
export const RecoveryCard: React.FC<{ recovery: Recovery | null }> = ({ recovery }) => (
  <section className="card !p-4 sm:!p-8 flex flex-col gap-4">
    <h3 className="text-[20px] font-bold">{recovery ? SAID[recovery.level]() : tr('Recovery')}</h3>
    {recovery ? (
      <>
        <div className="flex flex-wrap gap-x-12 gap-y-4">
          <Figure name={tr('Resting heart rate')} value={recovery.resting} usual={recovery.usualResting} />
          <Figure name={tr('HRV, recovery')} value={recovery.hrv} usual={recovery.usualHrv} />
          <Figure name={tr('Skin warmth against your usual')} value={recovery.temp === undefined ? undefined : `${recovery.temp > 0 ? '+' : ''}${recovery.temp}°`} />
        </div>
        <p className="text-[14px] text-ink-mute">{tr('A resting rate above your usual, or an HRV below it, is a body still busy. A sign to go by, not a diagnosis.')}</p>
      </>
    ) : <p className="text-[16px] text-ink-mute">{tr('The watch needs a week of days before it knows what is usual for you.')}</p>}
  </section>
);
