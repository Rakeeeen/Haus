import { PageFrame } from '@/ui/PageFrame';
import React, { useEffect } from 'react';
import { NAME } from '@/constants/brand';
import { PageHeader } from '@/ui/PageHeader';
import { Tabs } from '@/ui/Tabs';
import { FocusAnalysis } from '@/features/focus/FocusAnalysis';
import { FocusStage } from '@/features/focus/FocusStage';
import { FocusToday } from '@/features/focus/FocusToday';
import { useFocusStage } from '@/features/focus/useFocusStage';
import { tr } from '@/lib/i18n';
import { PageColumn } from '@/ui/PageColumn';

const PAGE_TABS = [{ value: 'focus', label: tr('Focus Time') }, { value: 'analysis', label: tr('Analysis') }] as const;

/** The Focus page: the timer on one tab; today's sessions and the analysis of past ones on the other. */
export const Pomodoro: React.FC<{ navigate: (to: string) => void }> = ({ navigate }) => {
  const [tab, setTab] = React.useState<'focus' | 'analysis'>('focus');
  useEffect(() => { document.title = `${NAME} — ${tr('Focus')}`; }, []);
  const { wide, state } = useFocusStage();

  return (
    <PageFrame>
      <PageHeader
        crumbs={[{ label: tr('Home'), to: 'home' }, { label: tr('Focus') }]}
        title={tr('Focus time')}
        navigate={navigate}
        aside={<Tabs layoutId="pomodoroTab" ruled value={tab} onChange={setTab} options={PAGE_TABS} className="md:mb-1" />}
      />
      <PageColumn>
        {tab === 'focus' && <FocusStage state={state} wide={wide} />}
        {tab === 'analysis' && <div className="flex flex-col gap-4"><FocusToday /><FocusAnalysis /></div>}
      </PageColumn>
    </PageFrame>
  );
};
