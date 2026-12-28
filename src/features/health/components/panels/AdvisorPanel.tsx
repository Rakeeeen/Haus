import React from 'react';
import { Insights } from '@/features/health/components/coach/Insights';
import { TodayPlan } from '@/features/health/components/coach/TodayPlan';
import { WeekReport } from '@/features/health/components/coach/WeekReport';
import { Yesterday } from '@/features/health/components/coach/Yesterday';
import { BurnCard } from '@/features/health/components/panels/BurnCard';
import { StepsCard } from '@/features/health/components/panels/StepsCard';
import { useAdvisor } from '@/features/health/useAdvisor';

/** The advisor: what to do today first, then how the week went and what the days show. */
export const AdvisorPanel: React.FC<{ today: string }> = ({ today }) => {
  const advisor = useAdvisor(today);
  return (
    <div className="flex flex-col gap-6">
      <TodayPlan plan={advisor.plan} exam={advisor.exam} />
      <Yesterday items={advisor.yesterday} />
      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <WeekReport report={advisor.report} />
        <div className="flex flex-col gap-6">
          <Insights patterns={advisor.patterns} recovery={advisor.recovery?.level === 'tired' ? null : advisor.recovery} />
          <BurnCard burn={advisor.burn} budget={advisor.budget} onBudget={advisor.setBudget} />
          {advisor.stepOffer && <StepsCard offer={advisor.stepOffer} onTake={advisor.setSteps} />}
        </div>
      </div>
    </div>
  );
};
