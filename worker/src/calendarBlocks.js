// Hamed's calendar blocks, as the bot reads them — pure rules, no network and no Firestore (features/calendarSync.js does
// both). What is kept of an event is only what Haus needs: its name and when it runs.

/** How far ahead the blocks are kept: enough that a Mac that was off for days still leaves the app a schedule. */
export const DAYS_AHEAD = 14;

const MINUTE = 60_000;
/** Waits after a failed read: quick at first (a Mac waking up has no network for a moment), then up to five minutes. */
const RETRY_DELAYS = [30_000, MINUTE, 2 * MINUTE, 5 * MINUTE];

/** How long to wait before trying again, after `failures` failed reads in a row (1 = the first). */
export const retryDelay = (failures) => RETRY_DELAYS[Math.min(Math.max(failures, 1), RETRY_DELAYS.length) - 1];

/** The stretch of time to read: from the start of yesterday (a block that runs past midnight) to `DAYS_AHEAD` days on. */
export function syncWindow(now = new Date()) {
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + DAYS_AHEAD + 1);
  return { timeMin: from.toISOString(), timeMax: to.toISOString() };
}

/**
 * Google's events as blocks, earliest first. Left out: all-day entries (no time to sort by), cancelled ones, "working
 * location" markers, and anything with no name.
 */
export function toBlocks(events) {
  return events
    .filter((e) => e && e.status !== 'cancelled' && e.eventType !== 'workingLocation' && e.start?.dateTime && e.end?.dateTime && e.summary?.trim())
    .map((e) => ({ id: String(e.id), title: e.summary.trim(), start: e.start.dateTime, end: e.end.dateTime }))
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start) || a.title.localeCompare(b.title));
}

export const sameBlocks = (a, b) => JSON.stringify(a) === JSON.stringify(b);
