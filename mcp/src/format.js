// Pure formatting helpers for the bot's messages (formatTime mirrors src/lib/format.ts, which the web app uses for its timers).

/** Seconds → `MM:SS` (minutes grow past 99, no leading zero once ≥ 100). */
export function formatTime(sec) {
  const totalMins = Math.floor(sec / 60);
  const m = totalMins >= 100 ? String(totalMins) : String(totalMins).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

/** Minute count → human duration: 45 → "45m", 90 → "1h 30m", 120 → "2h", 0 → "0m". */
export function formatDurationText(totalMinutes) {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/** "HH:MM" (24-hour) → "9:05 AM" — every time the bot shows is 12-hour. Anything that isn't a time comes back unchanged. */
export function to12Hour(hhmm) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm));
  if (!match) return hhmm;
  const hour = Number(match[1]);
  return `${hour % 12 || 12}:${match[2]} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** Egyptian pounds with thousands separators, piastres kept when there are any: 255.5 → "255.50 EGP". Mirrors the app. */
export function formatEGP(value) {
  const digits = Number.isInteger(Math.round(value * 100) / 100) ? 0 : 2;
  return `${value.toLocaleString('en-EG', { minimumFractionDigits: digits, maximumFractionDigits: digits })} EGP`;
}
