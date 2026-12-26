import React, { useCallback, useEffect, useRef, useState } from 'react';
import { NAME } from '@/constants/brand';
import type { Organ } from '@/domain/health/body';
import { AdvisorPanel } from '@/features/health/components/panels/AdvisorPanel';
import { BodyPanel } from '@/features/health/components/panels/BodyPanel';
import { FoodPanel } from '@/features/health/components/panels/FoodPanel';
import { MovePanel } from '@/features/health/components/panels/MovePanel';
import { SleepPanel } from '@/features/health/components/panels/SleepPanel';
import { WaterPanel } from '@/features/health/components/panels/WaterPanel';
import { HeartStage } from '@/features/health/components/stage/HeartStage';
import { PulseBand } from '@/features/health/components/stage/PulseBand';
import { PullWatch } from '@/features/health/components/PullWatch';
import { useBodyToday } from '@/features/health/useBodyToday';
import { PageFrame } from '@/ui/PageFrame';
import { PageHeader } from '@/ui/PageHeader';
import { Tabs } from '@/ui/Tabs';
import { useNow } from '@/ui/useNow';
import { tr } from '@/lib/i18n';

type Part = Organ | 'body' | 'advisor';
const PARTS: { value: Part; label: string }[] = [
  { value: 'food', label: tr('Food') }, { value: 'sleep', label: tr('Sleep') }, { value: 'move', label: tr('Movement') },
  { value: 'water', label: tr('Water') }, { value: 'body', label: tr('Body') }, { value: 'advisor', label: tr('Advisor') },
];

/** Health: his body as one living picture that says what the day is short of, and under it the part he picks. */
export const Health: React.FC<{ navigate: (to: string) => void }> = ({ navigate }) => {
  const now = useNow();
  const body = useBodyToday(now);
  const [part, setPart] = useState<Part>('food');
  const below = useRef<HTMLDivElement>(null);
  useEffect(() => { document.title = `${NAME} — ${tr('Health')}`; }, []);

  const choose = useCallback((next: Part) => {
    setPart(next);
    below.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return (
    <PageFrame>
      <PageHeader crumbs={[{ label: tr('Home'), to: 'home' }, { label: tr('Health') }]} title={tr('Health')} navigate={navigate} className="max-w-page mb-2" />
      <div className="w-full max-w-page mx-auto flex flex-col gap-6">
        <p className="text-[18px] sm:text-[20px]">
          {tr('Your day is {n}% there.', { n: body.percent })} <strong>{body.advice.action}</strong>
        </p>
        <div className="flex flex-col gap-2">
          <HeartStage tip={body.advice.state} rates={body.rates} shares={body.shares} readings={body.readings} chosen={part} onChoose={choose} />
          <PulseBand watch={body.watch} rhythm={body.rhythm} />
          {body.watch && <PullWatch readAt={body.watch.readAt} />}
        </div>
        <div ref={below} className="scroll-mt-6 min-h-[70vh] flex flex-col gap-8 pt-6">
          <Tabs layoutId="healthTab" ruled className="max-[380px]:gap-4" value={part} onChange={setPart} options={PARTS} />
          {part === 'food' && <FoodPanel today={body.today} />}
          {part === 'sleep' && <SleepPanel watch={body.watch} today={body.today} />}
          {part === 'move' && <MovePanel watch={body.watch} today={body.today} />}
          {part === 'water' && <WaterPanel today={body.today} onOpen={() => navigate('water')} />}
          {part === 'body' && <BodyPanel />}
          {part === 'advisor' && <AdvisorPanel today={body.today} />}
        </div>
      </div>
    </PageFrame>
  );
};
