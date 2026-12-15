import { arabicCount, MINUTE, spokenFocusLine } from '@/domain/arabicCount';
import { formatAmount } from '@/domain/finance/money';
import { PlantVector } from '@/shared/water/PlantVector';
import { WATER_GOAL } from '@/domain/waterPlant';
import type { Task } from '@/domain/work/types';
import type { TaskProgress } from '@/domain/work/progress';
import { FinanceVector, FocusVector, TasksVector, TimeVector } from '@/features/home/components/visuals';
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

/** The small cards, in the order they are stacked — Water, Tasks, Focus, Finance, Time. A guest has no Finance. */
export function buildDockCards(input: { isOwner: boolean; glasses: number; dueToday: readonly Task[]; taskProgress: TaskProgress; focus: FocusState; totalPhysical: number }): DockCard[] {
  const { isOwner, glasses, dueToday, taskProgress, focus, totalPhysical } = input;
  const focusMetric = focus.running || focus.overtime || focus.paused
    ? (focus.overtime
        ? byLang(`+${Math.floor(focus.overtimeSeconds / 60)}m`, `+${arabicCount(Math.floor(focus.overtimeSeconds / 60), MINUTE)}`)
        : `${Math.floor(focus.timeLeft / 60)}:${String(focus.timeLeft % 60).padStart(2, '0')}`)
    : byLang(`${focus.minutes > 0 ? focus.hours : '0'}h`, spokenFocusLine(focus.minutes));
  const cards: DockCard[] = [
    { id: 'water', title: tr('Water'), Vector: PlantVector, route: 'water', metric: null, subText: tr('GLASSES TODAY'), count: { value: glasses, of: WATER_GOAL } },
    { id: 'tasks', title: tr('Tasks'), Vector: TasksVector, route: 'work', metric: String(dueToday.length), subText: tr('DUE TODAY'), dots: taskProgress },
    {
      id: 'pomodoro', title: tr('Your Focus'), Vector: FocusVector, route: 'pomodoro', metric: focusMetric,
      subText: focus.overtime ? tr('OVERTIME') : focus.paused ? tr('PAUSED') : focus.running ? (focus.mode === 'break' ? tr('BREAK') : tr('FOCUS')) : tr('FOCUSED TODAY'),
    },
    { id: 'finance', title: tr('Finance'), Vector: FinanceVector, route: 'finance', metric: totalPhysical > 0 ? formatAmount(totalPhysical) : '—', subText: tr('TOTAL BALANCE') },
    { id: 'time', title: tr('Time'), Vector: TimeVector, route: null, metric: null, subText: tr('EGYPT') },
  ];
  return cards.filter((card) => isOwner || card.id !== 'finance');
}
