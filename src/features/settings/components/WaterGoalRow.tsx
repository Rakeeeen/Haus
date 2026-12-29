import React from 'react';
import { useWaterGoal } from '@/data/useWaterGoal';
import { WATER_GOAL_RANGE } from '@/domain/water';
import { tr } from '@/lib/i18n';
import { IconButton } from '@/ui/Button';
import { IconMinus, IconPlus } from '@/ui/icons';
import { SettingRow } from '@/ui/SettingRow';

/** Under Water's switch: how many glasses make a day. */
export const WaterGoalRow: React.FC = () => {
  const [goal, setGoal] = useWaterGoal();
  return (
    <SettingRow nested label={tr('Daily goal')} hint={tr('Glasses a day.')}>
      <span className="flex items-center gap-3">
        <IconButton size="sm" tone="outline" aria-label={tr('One glass less')} disabled={goal <= WATER_GOAL_RANGE.min} onClick={() => setGoal(goal - 1)}><IconMinus size={14} /></IconButton>
        <output className="w-8 text-center font-sans-main text-[16px] font-bold tabular-nums text-ink">{goal}</output>
        <IconButton size="sm" tone="outline" aria-label={tr('One glass more')} disabled={goal >= WATER_GOAL_RANGE.max} onClick={() => setGoal(goal + 1)}><IconPlus size={14} /></IconButton>
      </span>
    </SettingRow>
  );
};
