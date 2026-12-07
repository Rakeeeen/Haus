import { addDays } from '@/domain/drill/calendar';
import { seededRng } from '@/domain/drill/random';
import type { DrillState, ReviewCase, Tool } from '@/domain/drill/types';

/**
 * Days until a learned tool comes back, by how many reviews in a row it has passed. A miss starts it over at a day.
 * Spacing that widens as recall holds is what keeps it for months; a gap a little too long costs less than one too short.
 */
export const REVIEW_GAPS: readonly number[] = [1, 3, 7, 21, 60, 120];

/** The library in the order new tools come: one from each group in turn. */
export function interleave(groups: readonly (readonly Tool[])[]): Tool[] {
  const out: Tool[] = [];
  const longest = Math.max(0, ...groups.map((g) => g.length));
  for (let i = 0; i < longest; i++) for (const g of groups) if (g[i]) out.push(g[i]);
  return out;
}

export function newToolsLeft(state: DrillState, library: readonly Tool[]): number {
  return library.filter((t) => !state.tools[t.id]).length;
}

/**
 * Today's tool. The one learned today if there is one, else the next not yet learned. Once the library has none left,
 * the tool longest unseen comes round again (`fresh` false), until a new batch is written.
 */
export function todaysTool(state: DrillState, library: readonly Tool[], day: string): { tool: Tool; fresh: boolean } | null {
  const learnedToday = library.find((t) => state.tools[t.id]?.learned === day);
  if (learnedToday) return { tool: learnedToday, fresh: true };
  const revisitedToday = library.find((t) => state.tools[t.id]?.revisited === day);
  if (revisitedToday) return { tool: revisitedToday, fresh: false };
  const next = library.find((t) => !state.tools[t.id]);
  if (next) return { tool: next, fresh: true };
  const lastSeen = (t: Tool) => {
    const p = state.tools[t.id];
    return p.revisited && p.revisited > p.learned ? p.revisited : p.learned;
  };
  const oldest = [...library].sort((a, b) => lastSeen(a).localeCompare(lastSeen(b)))[0];
  return oldest ? { tool: oldest, fresh: false } : null;
}

/** The day's tool has been met: a new one starts its reviews tomorrow; an old one shown again is only marked as seen. */
export function learnTool(state: DrillState, toolId: string, day: string): DrillState {
  const p = state.tools[toolId];
  if (p) return p.learned === day ? state : { ...state, tools: { ...state.tools, [toolId]: { ...p, revisited: day } } };
  const fresh = { learned: day, due: addDays(day, REVIEW_GAPS[0]), step: 0, right: 0, wrong: 0 };
  return { ...state, tools: { ...state.tools, [toolId]: fresh } };
}

/** The learned tool most overdue for review. Never the one learned or shown today. */
export function reviewTool(state: DrillState, library: readonly Tool[], day: string, today?: string): Tool | null {
  const due = library.filter((t) => {
    const p = state.tools[t.id];
    return p && p.due <= day && p.learned !== day && t.id !== today;
  });
  due.sort((a, b) => state.tools[a.id].due.localeCompare(state.tools[b.id].due));
  return due[0] ?? null;
}

/** A review answered: right moves it a gap further, wrong brings it back tomorrow. */
export function answerReview(state: DrillState, toolId: string, right: boolean, day: string): DrillState {
  const p = state.tools[toolId];
  if (!p) return state;
  const step = right ? Math.min(p.step + 1, REVIEW_GAPS.length - 1) : 0;
  const next = { ...p, step, due: addDays(day, REVIEW_GAPS[step]), right: p.right + (right ? 1 : 0), wrong: p.wrong + (right ? 0 : 1) };
  return { ...state, tools: { ...state.tools, [toolId]: next } };
}

export interface ReviewQuestion {
  situation: ReviewCase;
  /** Four tools in a mixed order, the right one among them. */
  options: Tool[];
}

/**
 * The situation for a review, turning through the tool's own, and four tools to choose from: the right one and three it can
 * be taken for, learned ones from its own group first. Telling near tools apart is what the review is for.
 */
export function reviewQuestion(tool: Tool, state: DrillState, library: readonly Tool[], day: string): ReviewQuestion {
  const r = seededRng(`${day}:review:${tool.id}`);
  const p = state.tools[tool.id];
  const situation = tool.review[((p?.right ?? 0) + (p?.wrong ?? 0)) % tool.review.length];
  const others = library.filter((t) => t.id !== tool.id);
  const tiers = [
    others.filter((t) => state.tools[t.id] && t.family === tool.family),
    others.filter((t) => state.tools[t.id] && t.family !== tool.family),
    others.filter((t) => !state.tools[t.id] && t.family === tool.family),
    others.filter((t) => !state.tools[t.id] && t.family !== tool.family),
  ];
  const decoys = tiers.flatMap((tier) => r.shuffle(tier)).slice(0, 3);
  return { situation, options: r.shuffle([tool, ...decoys]) };
}
