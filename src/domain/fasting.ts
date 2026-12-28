/** Fasting: which days are fasted. A fast turns the water day around (`domain/waterDay`). */

/** What a person keeps about their fasting (`water_fasting`, among their own values). */
export interface Fasting {
  /** Days they answered for themself (`toDateString()` → fasting or not): only the latest few. */
  days?: Record<string, boolean>;
  /** Ramadan is fasted without saying so; false once switched off. */
  ramadan?: boolean;
  /** Days Egypt's Hijri date stands from the calculated one, as this device last learned it (`useHijriShift`); never saved. */
  hijriShift?: number;
}

/** The answers kept: yesterday's still decides the night that follows it. */
const DAYS_KEPT = 3;
const RAMADAN = 9;
// The Umm al-Qura calendar, the browser's own, moved by the days Egypt's sighting stands from it.
const HIJRI_MONTH = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric' });

export const isRamadan = (day: Date, shift = 0): boolean =>
  parseInt(HIJRI_MONTH.format(new Date(day.getFullYear(), day.getMonth(), day.getDate() + shift, 12)), 10) === RAMADAN;

/** The first day of Ramadan from `now` on (today, in Ramadan). */
export function nextRamadan(shift = 0, now: Date = new Date()): Date {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  while (!isRamadan(day, shift)) day.setDate(day.getDate() + 1);
  return day;
}

/** Whether `day` is fasted: what they said about it, else Ramadan's rule. */
export const fastsOn = (fasting: Fasting, day: Date): boolean =>
  fasting.days?.[day.toDateString()] ?? (fasting.ramadan !== false && isRamadan(day, fasting.hijriShift));

/** Today's answer, «fasting» or «not fasting», kept beside the last few. */
export function markFasting(fasting: Fasting, on: boolean, now: Date = new Date()): Fasting {
  const days = { ...fasting.days, [now.toDateString()]: on };
  const latest = Object.keys(days).sort((a, b) => Date.parse(b) - Date.parse(a)).slice(0, DAYS_KEPT);
  return { ...fasting, days: Object.fromEntries(latest.map((key) => [key, days[key]])) };
}
