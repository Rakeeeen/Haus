import { SLEEP_BLOCK } from '@/domain/health/reading';
import type { CalendarBlock } from '@/domain/work/blocks';

/** What his calendar says around now, for the health words: exams near, and what he is on at this moment. */
export interface DayContext {
  /** The next exam within a day and a half, as an ISO time. */
  exam?: string;
  examDays: boolean;
  doing?: string;
}

const EXAM = /امتحان|\bexam\b/i;
const HOUR = 3_600_000;
const SOON = 36 * HOUR;
/** Exams are on from this long before one until a day after it. */
const AROUND = 5 * 24 * HOUR;
const AFTER = 24 * HOUR;

export function dayContext(blocks: readonly CalendarBlock[], now: Date = new Date()): DayContext {
  const at = now.getTime();
  const exams = blocks.filter((block) => EXAM.test(block.title));
  const next = exams.find((block) => Date.parse(block.start) > at && Date.parse(block.start) - at < SOON);
  const examDays = exams.some((block) => Date.parse(block.start) - at < AROUND && at - Date.parse(block.end) < AFTER);
  const doing = blocks.find((block) => !SLEEP_BLOCK.test(block.title) && Date.parse(block.start) <= at && at < Date.parse(block.end));
  return { exam: next?.start, examDays, doing: doing?.title };
}
