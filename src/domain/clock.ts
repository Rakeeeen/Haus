import { arabicCount, HOUR } from '@/domain/arabicCount';
import { byLang, tr } from '@/lib/i18n';
/** The zone the Home dock's Time card reads in — home. */
export const HOME_TIME_ZONE = 'Africa/Cairo';

export interface ClockParts {
  /** "5" — no leading zero, 12-hour */
  hour: string;
  /** "07" */
  minute: string;
  /** "AM" | "PM" */
  period: string;
}

/** 12-hour time in `timeZone`, split into parts so the digits can be drawn dotted. */
export function getClockParts(timeZone: string, now: Date = new Date()): ClockParts {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hour: 'numeric', minute: '2-digit', hour12: true,
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return { hour: part('hour'), minute: part('minute'), period: part('dayPeriod') };
}

/** How many hours `timeZone` is ahead of home (negative: behind), at `now` — summer time included. */
export const hoursFromHome = (timeZone: string, now: Date = new Date()): number =>
  (zoneOffsetMs(timeZone, now.getTime()) - zoneOffsetMs(HOME_TIME_ZONE, now.getTime())) / 3_600_000;

/** "+2 h", "−2 h", "same time". */
export const offsetLabel = (hours: number): string => {
  if (hours === 0) return tr('same time');
  // In Arabic an offset is who is ahead of whom: "سابقنا بساعتين", "ورانا بساعة".
  const by = arabicCount(Math.abs(hours), HOUR);
  return byLang(`${hours > 0 ? '+' : '−'}${Math.abs(hours)} h`, `${hours > 0 ? 'سابقنا' : 'ورانا'} ب${/^\d/.test(by) ? `ـ${by}` : by}`);
};

/** The other zones, as the Home Time card lays them out: five for everyone, and `germany` for those it is given to (`extraClocksFor`). */
export type WorldClockId = 'london' | 'dubai' | 'australia' | 'saudi' | 'oman' | 'germany';

/**
 * Who sees Germany's clock: Mohamed Wael alone, found by the SHA-256 of his email (see lib/hashText.ts) — the page's code is public, and
 * his address doesn't belong in it. Everyone else, Hamed included, keeps the usual five.
 */
const GERMANY_CLOCK_FOR: readonly string[] = ['867347ff7c0e2b29a868f540c4ced646a915339788a7ff5fdd2bad8847e74c38'];

/** Clocks beyond the usual five, for the viewer whose email hashes to `hash` (null while it isn't known yet). */
export const extraClocksFor = (hash: string | null): WorldClockId[] => (hash && GERMANY_CLOCK_FOR.includes(hash) ? ['germany'] : []);

export interface ClockCell { id: WorldClockId; col: number; row: number }

/** The most rows the clocks stack in: London, Dubai and Australia down the right edge. */
export const MAX_CLOCK_ROWS = 3;

/**
 * How many rows of clocks fit in `available` px of height, when a row is `rowHeight` tall with `gap` between
 * rows — never fewer than one (the bottom row always stays) nor more than MAX_CLOCK_ROWS.
 */
export function clockRowsThatFit(available: number, rowHeight: number, gap: number): number {
  if (!(rowHeight > 0)) return MAX_CLOCK_ROWS;
  const rows = Math.floor((available + gap) / (rowHeight + gap));
  return Math.max(1, Math.min(MAX_CLOCK_ROWS, rows));
}

/**
 * The clocks as a mirrored "L" (┘): Australia at the bottom right with Dubai and London stacked above it, and Saudi
 * and Oman running left along the bottom row. A shorter card keeps all five: the top of the stack moves down into the
 * bottom row, London first and then Dubai, so with `rows` rows the stack has `rows - 1` clocks above the bottom row
 * and the bottom row grows to the left. Columns are counted from the left, so the stack stays at the right edge.
 * `extra` are clocks for this viewer alone: they join the left end of the bottom row, so the stack and the usual order don't move.
 */
export function clockLayout(rows: number, extra: readonly WorldClockId[] = []): { columns: number; cells: ClockCell[] } {
  const count = Math.max(1, Math.min(MAX_CLOCK_ROWS, Math.round(rows)));
  const stacked: WorldClockId[] = ['london', 'dubai'].slice(MAX_CLOCK_ROWS - count) as WorldClockId[];
  const moved: WorldClockId[] = ['london', 'dubai'].slice(0, MAX_CLOCK_ROWS - count) as WorldClockId[];
  const bottom: WorldClockId[] = [...extra, ...moved, 'oman', 'saudi', 'australia'];
  const columns = bottom.length;
  return {
    columns,
    cells: [
      ...stacked.map((id, i) => ({ id, col: columns, row: i + 1 })),
      ...bottom.map((id, i) => ({ id, col: i + 1, row: count })),
    ],
  };
}

/** UTC offset of `timeZone` at `at`, in ms — via Intl so DST is handled by the platform. */
export function zoneOffsetMs(timeZone: string, at: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(new Date(at));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return asUtc - Math.floor(at / 1000) * 1000;
}

/** A time stored as "9:05 AM" (a focus session's), as shown: the period in the page's language ("9:05 ص"). */
export function shownClockTime(stored: string): string {
  return stored.replace(/\s*(AM|PM)$/, (_, period: string) => ` ${period === 'AM' ? byLang('AM', 'ص') : byLang('PM', 'م')}`);
}

/** "HH:MM" (24-hour, as stored) → "9:05 AM". Anything that isn't a time comes back unchanged. */
export function to12Hour(hhmm: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!match) return hhmm;
  const hour = Number(match[1]);
  return `${hour % 12 || 12}:${match[2]} ${hour < 12 ? byLang('AM', 'ص') : byLang('PM', 'م')}`;
}

/** A moment as "9:05 AM" on the device's clock. */
export const clock12 = (at: Date): string => to12Hour(`${at.getHours()}:${String(at.getMinutes()).padStart(2, '0')}`);
