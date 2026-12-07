/**
 * The morning thinking session: a few minutes that open Haus once a day. Each day brings one thinking tool (seen first in
 * two cases from different fields, then named), applies it to something real in Hamed's own work, brings an older tool
 * back in a new situation when it is due, and keeps a book of his forecasts that come back on the day they are decided.
 */

/** The six groups the library is written in. A new tool each day turns over the groups, so no week is all one kind. */
export type FamilyId = 'problem' | 'systems' | 'decisions' | 'traps' | 'ideas' | 'opportunity';

/** One of the two cases a tool is first met in: which field it is from, and what happened. */
export interface ToolCase {
  field: string;
  story: string;
}

/** A short situation for the review: the tool fits it, and `why` says how. */
export interface ReviewCase {
  text: string;
  why: string;
}

export interface Tool {
  /** Never renamed: progress is kept under it. */
  id: string;
  family: FamilyId;
  name: string;
  /** The tool in one line. */
  idea: string;
  /** Three or four lines on how to use it. */
  explain: string;
  cases: readonly [ToolCase, ToolCase];
  /** What the two cases share, in two or three plain points: what he ticks his own answer against. */
  points: readonly string[];
  /** Questions from life to apply it to, on a day without a fitting task. */
  apply: readonly string[];
  review: readonly ReviewCase[];
}

/** Where a learned tool stands: when it comes back, and how the reviews went. Days are `YYYY-MM-DD`. */
export interface ToolProgress {
  learned: string;
  due: string;
  /** How far along the review gaps it is (see REVIEW_GAPS). */
  step: number;
  right: number;
  wrong: number;
  /** The last day it was shown again as the day's tool, once the library had run out of new ones. */
  revisited?: string;
}

/** Why a forecast went wrong, as he judged it in the weekly look back. */
export type MissReason = 'base' | 'info' | 'overconfident' | 'luck';

export interface Forecast {
  id: string;
  text: string;
  /** How sure he was that it would happen, 0–100. */
  p: number;
  made: string;
  /** The day it is decided: it comes back that morning. */
  due: string;
  /**
   * A gold forecast: the 21-karat gram above `line` EGP on its day. `start` is the price when it was made, `end` the one
   * it was settled with. Haus settles these itself from the stored price; he never marks them.
   */
  gold?: { line: number; start: number; end?: number };
  outcome?: boolean;
  settled?: string;
  miss?: MissReason;
}

/** The parts of a day's session, in the order they come. */
export type StepId = 'settle' | 'weekly' | 'learn' | 'apply' | 'review' | 'forecast';
export const STEP_ORDER: readonly StepId[] = ['settle', 'weekly', 'learn', 'apply', 'review', 'forecast'];

export type DayStatus = 'open' | 'done' | 'skipped';

export interface DayRecord {
  status: DayStatus;
  done: StepId[];
}

/** The whole stored value (`dashboard/morning_drill`). */
export interface DrillState {
  days: Record<string, DayRecord>;
  tools: Record<string, ToolProgress>;
  forecasts: Forecast[];
}

export const EMPTY_DRILL: DrillState = { days: {}, tools: {}, forecasts: [] };

/** A stored value from before a field existed (or none yet) still reads as a whole state. */
export function asDrillState(v: Partial<DrillState> | null | undefined): DrillState {
  const days = Object.fromEntries(
    Object.entries(v?.days ?? {}).map(([k, d]) => [k, { status: d?.status ?? 'open', done: Array.isArray(d?.done) ? d.done : [] }]),
  );
  return { days, tools: v?.tools ?? {}, forecasts: Array.isArray(v?.forecasts) ? v.forecasts : [] };
}
