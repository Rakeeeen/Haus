import { buildPeriodReports, periodMultiplier, type ReportView } from '@/domain/report';
import { tr } from '@/lib/i18n';

export interface FocusReportPoint {
  name: string;
  hours: number;
}

/** Hours of focus per day the charts measure themselves against. */
export const DAILY_TARGET_HOURS = 10;

/** The target line for a chart: one day's worth per bar, scaled up for weeks and months. */
export const focusTargetHours = (view: ReportView) => DAILY_TARGET_HOURS * periodMultiplier(view);

const hours = (minutes: number) => Number((minutes / 60).toFixed(2));

/**
 * Focus hours for the charts. `history` holds finished days (keyed by `Date.toDateString()`);
 * `todayMinutes` — what's been focused so far today — is added on top.
 */
export function buildFocusReports(
  history: Record<string, { minutes?: number }>,
  todayMinutes: number,
  now: Date = new Date(),
): Record<ReportView, FocusReportPoint[]> {
  const minutes = Object.fromEntries(Object.entries(history).map(([key, day]) => [key, day.minutes || 0]));
  const reports = buildPeriodReports(minutes, todayMinutes, now);
  const toHours = (points: typeof reports.week) => points.map((p) => ({ name: p.name, hours: hours(p.value) }));
  return { week: toHours(reports.week), month: toHours(reports.month), year: toHours(reports.year) };
}

/** The line under a bar of the focus chart: how the hours compare with the target for that view. */
export function focusTip(hours: number, view: ReportView): string {
  const target = focusTargetHours(view);
  if (hours >= target) return tr('Elite Focus!');
  if (hours >= target * 0.7) return tr('Almost there!');
  return tr('Keep pushing');
}
