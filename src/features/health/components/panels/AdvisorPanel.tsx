import React from 'react';
import { BurnCard } from '@/features/health/components/panels/BurnCard';
import { RecoveryCard } from '@/features/health/components/panels/RecoveryCard';
import { StepsCard } from '@/features/health/components/panels/StepsCard';
import { WeekCard } from '@/features/health/components/panels/WeekCard';
import { useAdvisor } from '@/features/health/useAdvisor';

/** The advisor: what the figures mean once there are days of them. */
export const AdvisorPanel: React.FC<{ today: string }> = ({ today }) => {
  const advisor = useAdvisor(today);
  return (
    <div className="flex flex-col gap-6">
      <RecoveryCard recovery={advisor.recovery} />
      <BurnCard burn={advisor.burn} budget={advisor.budget} onBudget={advisor.setBudget} />
      {advisor.stepOffer && <StepsCard offer={advisor.stepOffer} onTake={advisor.setSteps} />}
      <WeekCard habits={advisor.week.habits} focus={advisor.week.focus} />
    </div>
  );
};
