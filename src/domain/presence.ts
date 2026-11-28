import { clock12 } from '@/domain/clock';

/**
 * What a guest is doing right now, and the sentences for each thing they do — for Hamed's Logs page. Only guests are
 * recorded; nothing they type is.
 */
export interface Presence {
  name: string;
  /** The page they are on, by its name. */
  page: string;
  glasses: number;
  focusRunning: boolean;
  focusMode: 'focus' | 'break';
  /** Minutes focused today. */
  focusMinutes: number;
  /** When this was last true, ISO. */
  at: string;
}

export const WATER_GOAL = 12;
/** An open tab says it is there this often… */
export const PRESENCE_EVERY_MS = 5 * 60_000;
/** …and never rewrites it twice within this, however much changes… */
export const PRESENCE_GAP_MS = 2 * 60_000;
/** …so one not heard from for this long has gone. */
const ONLINE_WITHIN_MS = 6 * 60_000;

/** How long to wait before writing presence again, given when it was last written. */
export const presenceWait = (lastAt: number, now: number = Date.now()): number => Math.max(0, lastAt + PRESENCE_GAP_MS - now);

const PAGES: Record<string, string> = {
  '': 'Home', water: 'Water', pomodoro: 'Focus', work: 'Tasks', 'work/tasks': 'All tasks', 'work/projects': 'Projects',
  'work/notes': 'Notes', finance: 'Finance',
};

/** The name of the page at `pathname` ("/work/projects/abc" → "A project"). */
export function pageName(pathname: string): string {
  const path = pathname.replace(/^\/+|\/+$/g, '');
  if (path.startsWith('work/projects/')) return 'A project';
  if (path.startsWith('work/notes/')) return 'A note';
  return PAGES[path] ?? 'Haus';
}

export const isOnline = (at: string, now: Date = new Date()): boolean => now.getTime() - Date.parse(at) < ONLINE_WITHIN_MS;

/** Where someone is, in a few words: online and on which page, or offline and since when. */
export function presenceLine(presence: Pick<Presence, 'at' | 'page'> | undefined, now: Date = new Date()): string {
  if (!presence) return 'Offline';
  if (isOnline(presence.at, now)) return `Online · ${presence.page}`;
  const at = new Date(presence.at);
  const day = at.toDateString() === now.toDateString() ? '' : `${at.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, `;
  return `Offline · seen ${day}${clock12(at)}`;
}

export const waterPercent = (glasses: number): number => Math.round((Math.min(WATER_GOAL, Math.max(0, glasses)) / WATER_GOAL) * 100);

export function focusLine(p: Pick<Presence, 'focusRunning' | 'focusMode' | 'focusMinutes'>): string {
  const today = `${p.focusMinutes}m today`;
  if (!p.focusRunning) return `Not focusing · ${today}`;
  return `${p.focusMode === 'break' ? 'On a break' : 'Focusing now'} · ${today}`;
}

export const openedText = (page: string) => `Opened ${page}`;

/** The sentence for a press on something labelled `label`, or null when there is nothing to call it. */
export function pressedText(label: string, page: string): string | null {
  const clean = label.replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  return `Pressed “${clean.length > 60 ? `${clean.slice(0, 59)}…` : clean}” on ${page}`;
}

export function waterText(before: number, after: number): string | null {
  if (after === before) return null;
  const now = `now ${after} of ${WATER_GOAL} (${waterPercent(after)}%)`;
  if (after > before) return `Drank water — ${now}`;
  return after === 0 ? 'Water went back to zero' : `Took a glass off — ${now}`;
}

export function focusText(
  before: { running: boolean; mode: 'focus' | 'break' }, after: { running: boolean; mode: 'focus' | 'break' },
): string | null {
  if (before.running === after.running && before.mode === after.mode) return null;
  const what = after.mode === 'break' ? 'the break' : 'the focus timer';
  if (after.running) return `Started ${what}`;
  if (before.running && before.mode === after.mode) return `Stopped ${what}`;
  return after.mode === 'break' ? 'Finished a focus session' : 'Left the break';
}
