import { daysBetween } from '@/domain/health/days';
import { dateKey } from '@/domain/health/log';
import type { CalendarBlock } from '@/domain/work/blocks';

/** What his calendar says around now, for the health words: whether exams are near. */
export interface DayContext {
  /** The next exam within a day and a half, as an ISO time. */
  exam?: string;
  examDays: boolean;
  /** The first exam ahead within a week: its subject and how many nights away. */
  coming?: { name: string; days: number };
  /** The clock hour tonight's studying ends, by the calendar. */
  studyUntil?: number;
}

const EXAM = /امتحان|\bexam\b/i;
const STUDY = /مذاكرة|\bstudy/i;
const WEEK = 7 * 24 * 3_600_000;
/** Tonight's studying starts within this long from now, or is on. */
const TONIGHT = 16 * 3_600_000;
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
  const ahead = exams.find((block) => Date.parse(block.start) > at && Date.parse(block.start) - at < WEEK);
  const study = blocks.find((block) => STUDY.test(block.title) && Date.parse(block.end) > at && Date.parse(block.start) - at < TONIGHT);
  const end = study ? new Date(study.end) : null;
  return {
    exam: next?.start,
    examDays,
    coming: ahead && { name: ahead.title.split(':').pop()!.trim(), days: daysBetween(dateKey(now), dateKey(new Date(ahead.start))) },
    studyUntil: end ? end.getHours() + end.getMinutes() / 60 : undefined,
  };
}
