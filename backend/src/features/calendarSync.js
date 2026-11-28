// Keeps Haus's copy of the calendar blocks (dashboard/calendar_blocks) up to date:
//  - reads the calendar when the bot starts and every minute after, so a change shows within about a minute;
//  - a read that fails is tried again after 30 seconds, then less often (at most every five minutes), until it works;
//  - a Mac that was asleep or off reads as soon as it is back (a missed minute-tick gives it away);
//  - Firestore is written only when the blocks changed, plus once an hour so the app can tell the copy is still fresh.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createCalendarClient, explainCalendarError } from '../lib/googleCalendar.js';
import { retryDelay, sameBlocks, syncWindow, toBlocks } from '../lib/calendarBlocks.js';
import { setDashboardValue } from '../lib/firestore.js';

export const CALENDAR_KEY = 'calendar_blocks';
export const SYNC_EVERY_MS = 60_000;
export const HEARTBEAT_MS = 60 * 60_000;
const TICK_MS = 60_000;
/** A minute-tick this late means the Mac slept. */
const SLEPT_MS = 3 * TICK_MS;
/** While it keeps failing, it says so at the first failure and then about once an hour. */
const LOG_EVERY_FAILURES = 12;

/**
 * The loop itself, with the reading and the saving passed in so it can be tested.
 * `read(now)` returns the blocks; `save(value)` stores them.
 */
export function createCalendarSync({ read, save, explain = (e) => e.message, now = () => new Date(), log = console }) {
  let saved = null;
  let savedAt = 0;
  let failures = 0;
  let busy = false;
  let stopped = true;
  let timer = null;
  let ticker = null;
  let lastTick = 0;

  const schedule = (delay) => {
    clearTimeout(timer);
    if (!stopped) timer = setTimeout(attempt, delay);
  };

  async function attempt() {
    if (busy || stopped) return;
    busy = true;
    let next = SYNC_EVERY_MS;
    try {
      const at = now();
      const blocks = await read(at);
      const changed = saved === null || !sameBlocks(saved, blocks);
      if (changed || at.getTime() - savedAt >= HEARTBEAT_MS) {
        await save({ blocks, fetchedAt: at.toISOString() });
        if (changed) log.log(`📅 Calendar read: ${blocks.length} blocks saved`);
        saved = blocks;
        savedAt = at.getTime();
      }
      if (failures > 0) log.log(`📅 Calendar is being read again (after ${failures} failed tries)`);
      failures = 0;
    } catch (error) {
      failures += 1;
      next = retryDelay(failures);
      if (failures === 1 || failures % LOG_EVERY_FAILURES === 0) log.error(`⚠️ Could not read the calendar (try ${failures}, trying again): ${explain(error)}`);
    } finally {
      busy = false;
      schedule(next);
    }
  }

  return {
    start() {
      stopped = false;
      lastTick = now().getTime();
      ticker = setInterval(() => {
        const at = now().getTime();
        const slept = at - lastTick > SLEPT_MS;
        lastTick = at;
        if (slept) void attempt();
      }, TICK_MS);
      return attempt();
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
      clearInterval(ticker);
    },
  };
}

const KEY_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'serviceAccountKey.json');

/** The calendar named by `CALENDAR_ID`, read with the bot's service account. Throws when the key is missing. */
export function calendarReader(calendarId) {
  const key = JSON.parse(fs.readFileSync(KEY_PATH, 'utf8'));
  const client = createCalendarClient({ key, calendarId });
  return {
    read: async (now) => toBlocks(await client.events(syncWindow(now))),
    explain: (error) => explainCalendarError(error, key.client_email),
  };
}

/** Starts following the calendar, when one is set up (`CALENDAR_ID` in backend/.env). */
export function watchCalendar(calendarId = process.env.CALENDAR_ID) {
  if (!calendarId) {
    console.log('📅 Calendar blocks are off: CALENDAR_ID is not set in backend/.env');
    return null;
  }
  const { read, explain } = calendarReader(calendarId);
  const sync = createCalendarSync({ read, explain, save: (value) => setDashboardValue(CALENDAR_KEY, value) });
  void sync.start();
  return sync;
}
