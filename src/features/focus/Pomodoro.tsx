import { PageFrame } from '@/ui/PageFrame';
import React, { useEffect } from 'react';
import { NAME } from '@/constants/brand';
import { PageHeader } from '@/ui/PageHeader';
import { Tabs } from '@/ui/Tabs';
import { FocusAnalysis } from '@/features/focus/FocusAnalysis';
import { FocusStage } from '@/features/focus/FocusStage';
import { tr } from '@/lib/i18n';

const PAGE_TABS = [{ value: 'focus', label: tr('Focus Time') }, { value: 'analysis', label: tr('Analysis') }] as const;

/** The Focus page: the timer on one tab, the analysis of past sessions on the other. */
export const Pomodoro: React.FC<{ navigate: (to: string) => void }> = ({ navigate }) => {
  const [tab, setTab] = React.useState<'focus' | 'analysis'>('focus');
  useEffect(() => { document.title = `${NAME} — ${tr('Focus')}`; }, []);

  return (
    <PageFrame>
      <PageHeader
        crumbs={[{ label: tr('Home'), to: 'home' }, { label: tr('Focus') }]}
        title={tr('Focus time')}
        navigate={navigate}
        aside={<Tabs layoutId="pomodoroTab" ruled value={tab} onChange={setTab} options={PAGE_TABS} className="md:mb-1" />}
      />
      <main className="w-full max-w-[1000px] mx-auto flex flex-col gap-6">
        {tab === 'focus' && <FocusStage />}
        {tab === 'analysis' && <FocusAnalysis />}
      </main>
    </PageFrame>
  );
};
