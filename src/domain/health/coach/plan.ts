/**
 * What to do today: at most three things, the ones his figures are furthest behind on, each with a target that can be
 * measured. Worked out from the days before, so a past day's plan can be worked out again and checked against what he did.
 */
import { weekReport, type PillarReport, type Report } from '@/domain/health/coach/report';
import type { Context, DayRecord, Pillar, Records } from '@/domain/health/coach/types';
import { shiftDay } from '@/domain/health/log';

const SHOWN = 3;
/** A pillar this good is left alone. */
const FINE = 90;
/** A night this far under the goal is a short one, in minutes. */
const SHORT_BY = 60;
const STEP = 500;
const FLOOR = 3000;
const WEIGH_EVERY = 30;

export type ActionKind = 'bed' | 'steps' | 'water' | 'log' | 'budget' | 'weigh';
/** Why it is asked for: what the screen words, with its figure. */
type Reason = 'study' | 'tired' | 'exam' | 'short-night' | 'short-week' | 'low-week' | 'unwritten' | 'over' | 'unweighed';

export interface Action {
  kind: ActionKind;
  reason: Reason;
  /** The figure the reason speaks of. */
  figure: number;
  /** What to reach (for `bed`, the clock hour; for `budget`, what to stay under). */
  target: number;
  /** How far he is today; null where it shows only tomorrow. */
  done: number | null;
}

type Ranked = Action & { rank: number };

const behind = (pillar: PillarReport): number => (pillar.score === null ? 0 : (FINE - pillar.score) / 100);

function bed(sleep: PillarReport, today: DayRecord, context: Context): Ranked | null {
  const { tired, examDays, studyUntil, goals, bedAt } = context;
  // A night of studying has no ordinary bedtime: what can be asked is to sleep the moment it ends.
  if (examDays && studyUntil !== undefined) return { kind: 'bed', reason: 'study', figure: today.asleep, target: studyUntil, done: null, rank: 2 };
  const short = today.asleep > 0 && today.asleep < goals.sleep - SHORT_BY;
  const reason: Reason | null = tired ? 'tired' : examDays ? 'exam' : short ? 'short-night' : behind(sleep) > 0 ? 'short-week' : null;
  if (!reason) return null;
  const figure = reason === 'short-week' ? sleep.average : today.asleep;
  return { kind: 'bed', reason, figure, target: bedAt, done: null, rank: behind(sleep) + (tired ? 0.5 : 0) + (examDays ? 0.4 : 0) + (short ? 0.3 : 0) };
}

/** The next step up, not the whole goal: a walk on top of what he does walk. A tired body, or one in exams, is asked for no more than usual. */
function steps(move: PillarReport, today: DayRecord, { goals, tired, examDays }: Context): Ranked | null {
  if (behind(move) <= 0) return null;
  const reach = Math.round((move.average + (tired || examDays ? 0 : 1500)) / STEP) * STEP;
  return { kind: 'steps', reason: 'low-week', figure: move.average, target: Math.min(goals.steps, Math.max(FLOOR, reach)), done: today.steps, rank: behind(move) };
}

function water(pillar: PillarReport, today: DayRecord, { goals }: Context): Ranked | null {
  if (behind(pillar) <= 0) return null;
  return { kind: 'water', reason: 'low-week', figure: pillar.average, target: Math.min(goals.glasses, pillar.average + 3), done: today.glasses, rank: behind(pillar) };
}

/** Writing comes first: nothing can be said of food that isn't written. */
function food(pillar: PillarReport, today: DayRecord, { goals }: Context): Ranked | null {
  if (pillar.days < 5) return { kind: 'log', reason: 'unwritten', figure: pillar.days, target: 3, done: today.meals, rank: (7 - pillar.days) / 10 };
  if (pillar.count >= pillar.days * 0.7) return null;
  return { kind: 'budget', reason: 'over', figure: pillar.days - pillar.count, target: goals.budget, done: today.eaten, rank: behind(pillar) };
}

const weigh = ({ weighedAgo }: Context): Ranked | null => (weighedAgo !== null && weighedAgo <= WEIGH_EVERY ? null
  : { kind: 'weigh', reason: 'unweighed', figure: weighedAgo ?? 0, target: 1, done: null, rank: 0.1 });

export function planFor(report: Report, today: DayRecord, context: Context): Action[] {
  const of = (id: Pillar) => report.pillars.find((p) => p.id === id)!;
  return [bed(of('sleep'), today, context), steps(of('move'), today, context), water(of('water'), today, context), food(of('food'), today, context), weigh(context)]
    .filter((action): action is Ranked => action !== null)
    .sort((a, b) => b.rank - a.rank)
    .slice(0, SHOWN)
    .map(({ rank, ...action }) => action);
}

/** Whether an action is met: null where the figures can't say yet. */
export function isKept(action: Action, day: DayRecord, next: DayRecord | null, context: Context): boolean | null {
  if (action.kind === 'bed') return next?.asleep ? next.asleep >= context.goals.sleep - SHORT_BY / 2 : null;
  if (action.kind === 'weigh') return null;
  if (action.kind === 'budget') return day.eaten > 0 ? day.eaten <= action.target : null;
  const done = { steps: day.steps, water: day.glasses, log: day.meals }[action.kind];
  return done >= action.target;
}

/** Yesterday's plan as it would have stood that morning, and what came of it. */
export function yesterdayKept(records: Records, context: Context, today: string): { action: Action; kept: boolean }[] {
  const day = shiftDay(today, -1);
  // What only today knows (a tired body, an exam ahead) is not held against yesterday.
  const then = { ...context, tired: false, examDays: false };
  return planFor(weekReport(records, then, day), records(day), then)
    .map((action) => ({ action, kept: isKept(action, records(day), records(today), then) }))
    // An exam night is not judged by an ordinary night's hours.
    .filter((one): one is { action: Action; kept: boolean } => one.kept !== null && !(context.examDays && one.action.kind === 'bed'));
}
