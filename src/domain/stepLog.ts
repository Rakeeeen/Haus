/**
 * The budget of what is recorded about guests, so it can never eat Firestore's free day (50,000 reads, 20,000 writes):
 * one document per guest per day, steps gathered and sent together, and hard ceilings on both.
 */
import type { ActivityEntry } from '@/domain/activity';

/** Gathered steps are sent this often (and when the tab is put away): at most 20 writes an hour per guest. */
export const FLUSH_EVERY_MS = 3 * 60_000;
/** The most steps one day keeps (firestore.rules refuses more); later ones are dropped. */
export const MAX_STEPS_A_DAY = 400;
/** The most of a step's sentence that is kept. */
export const MAX_STEP_TEXT = 120;
/** How many days of steps the Logs page reads: one document per guest per day. */
export const DAYS_SHOWN = 7;

export interface Step { at: string; text: string }
export interface StepDay { uid: string; name: string; day: string; lines: Step[] }

const pad = (n: number) => String(n).padStart(2, '0');
export const dayOf = (now: Date = new Date()): string => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
export const stepDocId = (uid: string, day: string): string => `${uid}_${day}`;
export const sinceDay = (now: Date = new Date()): string => dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (DAYS_SHOWN - 1)));

/** How many of `waiting` steps still fit in a day that has sent `sent`. */
export const stepsThatFit = (waiting: number, sent: number): number => Math.max(0, Math.min(waiting, MAX_STEPS_A_DAY - sent));

/** The day documents as the Logs page's lines. */
export const stepEntries = (days: readonly StepDay[]): ActivityEntry[] =>
  days.flatMap((d) => (d.lines ?? []).map((line, i) => ({ id: `${d.uid}_${d.day}_${i}`, uid: d.uid, name: d.name, type: 'step', text: line.text, at: line.at })));
