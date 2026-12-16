import React from 'react';
import { arabicCount, GLASS } from '@/domain/arabicCount';
import { buildGrowth, type GrowthView } from '@/domain/growth';
import { usePreference } from '@/data/usePreference';
import { oneOf } from '@/lib/useStoredState';
import { useMediaQuery } from '@/ui/useElementHeight';
import { FilterSelect, PERIOD_OPTIONS } from '@/ui/FilterSelect';
import { GrowthChart } from '@/ui/GrowthChart';
import { GrowthSteps } from '@/ui/GrowthSteps';
import { tr, byLang } from '@/lib/i18n';

/** Glasses as the page says them; a year's daily average keeps one decimal. */
const glassesSaid = (value: number) => {
  const n = Math.round(value * 10) / 10;
  if (n === 0) return tr('No glasses');
  return byLang(`${n} ${n === 1 ? 'glass' : 'glasses'}`, arabicCount(n, GLASS));
};

/** Water's growth: yesterday, today and tomorrow's aim, and the trend over the week, month or year with its arrow to tomorrow. */
export const WaterAnalytics: React.FC<{ history: Record<string, number>; glasses: number; goal: number }> = ({ history, glasses, goal }) => {
  const [view, setView] = usePreference<GrowthView>('water_report_period', 'week', oneOf<GrowthView>(['week', 'month', 'year']));
  const phone = useMediaQuery('(max-width: 639px)');
  // The live counter alone: buildGrowth adds today's archived tally from the history itself.
  const growth = buildGrowth(history, glasses, view, { goal, step: 1 });

  return (
    <div className="card">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-8">
        <h2 className="text-silver font-sans-main text-2xl font-black tracking-tight">{tr('Your growth')}</h2>
        <FilterSelect label={tr('Period')} value={view} onChange={setView} options={PERIOD_OPTIONS} />
      </div>
      <GrowthSteps yesterday={glassesSaid(growth.yesterday)} today={glassesSaid(growth.today)} tomorrow={glassesSaid(growth.tomorrow)} />
      <div className="mt-8">
        <GrowthChart points={growth.points} goal={goal} format={glassesSaid} aimLabel={tr('Aim for tomorrow')} compact={phone} />
      </div>
    </div>
  );
};
