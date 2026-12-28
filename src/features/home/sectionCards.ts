import { arabicCount, MINUTE, spokenFocusLine } from '@/domain/arabicCount';
import { formatAmount } from '@/domain/finance/money';
import { BowlIcon } from '@/shared/water/BowlIcon';
import { WATER_GOAL } from '@/domain/water';
import type { Task } from '@/domain/work/types';
import type { TaskProgress } from '@/domain/work/progress';
import { FinanceVector, HealthVector, FocusVector, PagesVector, TasksVector, TimeVector } from '@/features/home/components/visuals';
import type { CardId } from '@/features/home/useCardSelection';
import { pageTitle } from '@/domain/work/pages';
import type { LastPage } from '@/data/useLastPage';
import { tr, byLang } from '@/lib/i18n';

/** One section of Home: what its strip shows, and where its open card leads. */
export interface SectionCard {
  id: CardId;
  title: string;
  Vector: React.ComponentType<{ size?: number | string; fillLevel?: number; paused?: boolean }>;
  /** The page it opens (Water logs a glass on a second press instead). */
  route: string | null;
  /** The big number; null where the card draws something instead (Time's and Water's squared digits). */
  metric: string | null;
  /** What a strip must still say beside the figure, where the figure alone would mislead. */
  note?: string;
  /** Tasks only: the dots under the counter. */
  dots?: TaskProgress;
  /** Water only: the day's glasses of the goal, drawn in squares in place of the number. */
  count?: { value: number; of: number };
}

/** What the focus timer is doing, as its strip shows it. */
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

/** The sections, in order — Water, Tasks, Focus, Finance, Health, Pages, Time (Home stands Time first). A guest has no Finance, Health or Pages. */
export function buildSectionCards(input: { isOwner: boolean; glasses: number; dueToday: readonly Task[]; taskProgress: TaskProgress; focus: FocusState; totalPhysical: number; caloriesLeft: number; page: LastPage | null }): SectionCard[] {
  const { isOwner, glasses, dueToday, taskProgress, focus, totalPhysical, caloriesLeft, page } = input;
  const focusMetric = focus.running || focus.overtime || focus.paused
    ? (focus.overtime
        ? byLang(`+${Math.floor(focus.overtimeSeconds / 60)}m`, `+${arabicCount(Math.floor(focus.overtimeSeconds / 60), MINUTE)}`)
        : `${Math.floor(focus.timeLeft / 60)}:${String(focus.timeLeft % 60).padStart(2, '0')}`)
    : byLang(`${focus.minutes > 0 ? focus.hours : '0'}h`, spokenFocusLine(focus.minutes));
  const cards: SectionCard[] = [
    { id: 'water', title: tr('Water'), Vector: BowlIcon, route: 'water', metric: null, count: { value: glasses, of: WATER_GOAL } },
    { id: 'tasks', title: tr('Tasks'), Vector: TasksVector, route: 'work', metric: String(dueToday.length), dots: taskProgress },
    {
      id: 'pomodoro', title: tr('Your Focus'), Vector: FocusVector, route: 'pomodoro', metric: focusMetric,
      note: focus.overtime ? tr('OVERTIME') : focus.paused ? tr('PAUSED') : focus.running && focus.mode === 'break' ? tr('BREAK') : undefined,
    },
    { id: 'finance', title: tr('Finance'), Vector: FinanceVector, route: 'finance', metric: totalPhysical > 0 ? formatAmount(totalPhysical) : '—' },
    { id: 'health', title: tr('Health'), Vector: HealthVector, route: 'health', metric: Math.abs(caloriesLeft).toLocaleString('en-US'), note: caloriesLeft < 0 ? tr('OVER TODAY') : undefined },
    { id: 'pages', title: tr('Pages'), Vector: PagesVector, route: 'work/pages', metric: page ? pageTitle(page) : null },
    { id: 'time', title: tr('Time'), Vector: TimeVector, route: null, metric: null },
  ];
  return cards.filter((card) => isOwner || (card.id !== 'finance' && card.id !== 'health' && card.id !== 'pages'));
}
