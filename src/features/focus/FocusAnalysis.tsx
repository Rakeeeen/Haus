import React from 'react';
import { buildGrowth, type GrowthView } from '@/domain/growth';
import { DAILY_TARGET_HOURS } from '@/domain/focus/report';
import { usePomodoro } from '@/data/usePomodoro';
import { usePreference } from '@/data/usePreference';
import { oneOf } from '@/lib/useStoredState';
import { useMediaQuery } from '@/ui/useElementHeight';
import { FilterSelect, PERIOD_OPTIONS } from '@/ui/FilterSelect';
import { GrowthChart } from '@/ui/GrowthChart';
import { GrowthSteps } from '@/ui/GrowthSteps';
import { byLang, tr } from '@/lib/i18n';
import { arabicCount, SESSION, spokenFocusLine } from '@/domain/arabicCount';

/** Half an hour: one step up for tomorrow. */
const STEP_MINUTES = 30;
const GOAL_MINUTES = DAILY_TARGET_HOURS * 60;

/** Focus minutes as the page says them: hours with one decimal, or in Arabic as spoken ("ساعتين و١٠ دقايق"). */
const focusSaid = (minutes: number) => (minutes < 1 ? byLang('0h', 'ولا دقيقة') : byLang(`${Number((minutes / 60).toFixed(1))}h`, spokenFocusLine(Math.round(minutes))));

/** The Focus page's second tab: focus's growth, yesterday, today and tomorrow's aim, and the trend with its arrow to tomorrow. */
export const FocusAnalysis: React.FC = () => {
  const { sessions, weekStats, history, todayIdx } = usePomodoro();
  const [view, setView] = usePreference<GrowthView>('focus_report_period', 'week', oneOf<GrowthView>(['week', 'month', 'year']));
  const phone = useMediaQuery('(max-width: 639px)');
  const minutesToday = Math.round(weekStats?.[todayIdx]?.minutes || 0);
  const minutes = Object.fromEntries(Object.entries(history).map(([key, day]) => [key, day.minutes || 0]));
  const growth = buildGrowth(minutes, minutesToday, view, { goal: GOAL_MINUTES, step: STEP_MINUTES });

  return (
    <div className="card p-6 sm:p-8">
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-8">
        <div>
          <h2 className="text-silver text-2xl sm:text-3xl font-bold tracking-tight">{tr('Your growth')}</h2>
          <span className="block mt-2 font-sans-main text-sm font-bold text-ink-mute">
            {byLang(`${sessions} ${tr('sessions today')}`, `${arabicCount(sessions, SESSION)} ${tr('Today')}`)}
          </span>
        </div>
        <FilterSelect label={tr('Period')} value={view} onChange={setView} options={PERIOD_OPTIONS} />
      </div>
      <GrowthSteps yesterday={focusSaid(growth.yesterday)} today={focusSaid(growth.today)} tomorrow={focusSaid(growth.tomorrow)} />
      <div className="mt-8">
        <GrowthChart points={growth.points} goal={GOAL_MINUTES} format={focusSaid} aimLabel={tr('Aim for tomorrow')} compact={phone} />
      </div>
    </div>
  );
};
