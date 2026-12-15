import type { FocusLogEntry } from '@/domain/focus/session';

/**
 * Today's sessions, newest first. The log is kept newest first and carries no dates; the day's count does reset each day,
 * so today's are that many from the top.
 */
export const todaysSessions = (logs: readonly FocusLogEntry[], count: number): FocusLogEntry[] => logs.slice(0, Math.max(0, count));
