import { arabicCount, MINUTE, spokenFocusLine } from '@/domain/arabicCount';
import { formatAmount } from '@/domain/finance/money';
import { BowlIcon } from '@/shared/water/BowlIcon';
import { WATER_GOAL } from '@/domain/water';
import type { Task } from '@/domain/work/types';
import type { TaskProgress } from '@/domain/work/progress';
import { briefDuration } from '@/domain/focus/taskTime';
import { FinanceVector, HealthVector, FocusVector, TasksVector, TimeVector } from '@/features/home/components/visuals';
import type { DockCard } from '@/features/home/Dock';
import { tr, byLang } from '@/lib/i18n';

/** What the focus timer is doing, as the dock card shows it. */
export interface FocusState {
  running: boolean;
  overtime: boolean;
  paused: boolean;
  mode: string;
  /** Seconds left in the session, and seconds past its end in overtime. */
  timeLeft: number;
  overtimeSeconds: number;
  /** Focus minutes finished today, and the same in hours ("1.5"). */
  minutes: number;
  hours: string;
}

/** The small cards, in the order they are stacked — Water, Tasks, Focus, Finance, Health, Time. A guest has no Finance or Health. */
export function buildDockCards(input: { isOwner: boolean; glasses: number; dueToday: readonly Task[]; taskProgress: TaskProgress; focus: FocusState; totalPhysical: number; caloriesLeft: number }): DockCard[] {
  const { isOwner, glasses, dueToday, taskProgress, focus, totalPhysical, caloriesLeft } = input;
  const focusMetric = focus.running || focus.overtime || focus.paused
    ? (focus.overtime
        ? byLang(`+${Math.floor(focus.overtimeSeconds / 60)}m`, `+${arabicCount(Math.floor(focus.overtimeSeconds / 60), MINUTE)}`)
        : `${Math.floor(focus.timeLeft / 60)}:${String(focus.timeLeft % 60).padStart(2, '0')}`)
    : byLang(`${focus.minutes > 0 ? focus.hours : '0'}h`, spokenFocusLine(focus.minutes));
  // Only the Arabic is long enough to need it; a running clock fits as it is.
  const focusShort = focus.overtime ? byLang(focusMetric, `+${briefDuration(Math.floor(focus.overtimeSeconds / 60))}`)
    : focus.running || focus.paused ? focusMetric : byLang(focusMetric, briefDuration(focus.minutes));
  const cards: DockCard[] = [
    { id: 'water', title: tr('Water'), Vector: BowlIcon, route: 'water', metric: null, subText: tr('GLASSES TODAY'), count: { value: glasses, of: WATER_GOAL } },
    { id: 'tasks', title: tr('Tasks'), Vector: TasksVector, route: 'work', metric: String(dueToday.length), subText: tr('DUE TODAY'), dots: taskProgress },
    {
      id: 'pomodoro', title: tr('Your Focus'), Vector: FocusVector, route: 'pomodoro', metric: focusMetric, short: focusShort,
      live: focus.running || focus.overtime || focus.paused,
      subText: focus.overtime ? tr('OVERTIME') : focus.paused ? tr('PAUSED') : focus.running ? (focus.mode === 'break' ? tr('BREAK') : tr('FOCUS')) : tr('FOCUSED TODAY'),
    },
    { id: 'finance', title: tr('Finance'), Vector: FinanceVector, route: 'finance', metric: totalPhysical > 0 ? formatAmount(totalPhysical) : '—', subText: tr('TOTAL BALANCE') },
    { id: 'health', title: tr('Health'), Vector: HealthVector, route: 'health', metric: Math.abs(caloriesLeft).toLocaleString('en-US'), subText: tr(caloriesLeft < 0 ? 'OVER TODAY' : 'CALORIES LEFT') },
    { id: 'time', title: tr('Time'), Vector: TimeVector, route: null, metric: null, subText: tr('EGYPT') },
  ];
  return cards.filter((card) => isOwner || (card.id !== 'finance' && card.id !== 'health'));
}
