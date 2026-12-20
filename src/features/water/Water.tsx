import React, { useEffect, useState } from 'react';
import { PageFrame } from '@/ui/PageFrame';
import { PageHeader } from '@/ui/PageHeader';
import { PageColumn } from '@/ui/PageColumn';
import { Tabs } from '@/ui/Tabs';
import { NAME } from '@/constants/brand';
import { WATER_GOAL } from '@/domain/water';
import { tr } from '@/lib/i18n';
import { useWaterDay } from '@/features/water/useWaterDay';
import { WaterToday } from '@/features/water/WaterToday';
import { WaterWeek } from '@/features/water/WaterWeek';
import { WaterAnalytics } from '@/features/water/WaterAnalytics';

const PAGE_TABS = [{ value: 'water', label: tr('Water') }, { value: 'analytics', label: tr('Analytics') }] as const;

/** The Water page: today and the week on one tab, the numbers on the other. */
export const Water: React.FC<{ navigate: (to: string) => void }> = ({ navigate }) => {
  const day = useWaterDay();
  const [tab, setTab] = useState<'water' | 'analytics'>('water');
  useEffect(() => { document.title = `${NAME} — ${tr('Water')}`; }, []);

  return (
    <PageFrame>
      <PageHeader
        crumbs={[{ label: tr('Home'), to: 'home' }, { label: tr('Water') }]}
        title={tr('Water')}
        navigate={navigate}
        aside={<Tabs layoutId="waterTab" ruled value={tab} onChange={setTab} options={PAGE_TABS} className="md:mb-1" />}
      />
      <PageColumn>
        {tab === 'water' && (<>
          <WaterToday day={day} />
          <WaterWeek history={day.history} currentKey={day.currentKey} glasses={day.shownGlasses} />
        </>)}
        {tab === 'analytics' && <WaterAnalytics history={day.history} glasses={day.glasses} goal={WATER_GOAL} />}
      </PageColumn>
    </PageFrame>
  );
};
