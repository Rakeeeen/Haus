import React from 'react';
import { DayBars } from '@/features/guests/components/DayBars';
import { Section, Unread } from '@/features/guests/components/Section';
import type { GuestFigures } from '@/features/guests/useGuest';
import { WaterBowl } from '@/shared/water/WaterBowl';
import { tr } from '@/lib/i18n';

/** Their water: today's bowl, then the days before it. */
export const WaterCard: React.FC<{ figures: GuestFigures }> = ({ figures }) => {
  const { loading, unreadable, glasses, goal, waterDays } = figures;
  const known = !loading && !unreadable;
  const said = tr('{n} of {of}', { n: glasses, of: goal });
  return (
    <Section box title={tr('Water')} figure={known ? said : undefined}>
      {unreadable && <Unread />}
      {known && (
        <>
          <div className="flex-1 min-h-0 flex items-center justify-center">
            <WaterBowl glasses={glasses} goal={goal} label={said} style={{ width: 'min(100%, 20rem, 68vw - 2rem)' }} />
          </div>
          <h3 className="text-[12px] font-bold text-ink-mute">{tr('Glasses a day')}</h3>
          <DayBars days={waterDays} label={tr('Glasses a day')} />
        </>
      )}
    </Section>
  );
};
