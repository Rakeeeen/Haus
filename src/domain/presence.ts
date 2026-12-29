import { arabicDuration } from '@/domain/arabicCount';
import { byLang, tr } from '@/lib/i18n';
import { locale } from '@/lib/lang';
import { clock12 } from '@/domain/clock';
import { DEFAULT_WATER_GOAL } from '@/domain/water';

/**
 * What a guest is doing right now, and the sentences for each thing they do — for Hamed's Logs page. Only guests are
 * recorded; nothing they type is.
 */
export interface Presence {
  name: string;
  /** The page they are on, by its name. */
  page: string;
  glasses: number;
  /** Their glasses a day; absent from a page not yet updated. */
  goal?: number;
  focusRunning: boolean;
  focusMode: 'focus' | 'break';
  /** Minutes focused today. */
  focusMinutes: number;
  /** When this was last true, ISO. */
  at: string;
}

/** An open tab says it is there this often… */
export const PRESENCE_EVERY_MS = 5 * 60_000;
/** …and never rewrites it twice within this, however much changes… */
const PRESENCE_GAP_MS = 2 * 60_000;
/** …so one not heard from for this long has gone. */
const ONLINE_WITHIN_MS = 6 * 60_000;

/** How long to wait before writing presence again, given when it was last written. */
export const presenceWait = (lastAt: number, now: number = Date.now()): number => Math.max(0, lastAt + PRESENCE_GAP_MS - now);

export const PAGE_AR: Record<string, string> = {
  Home: 'الرئيسية', Water: 'المية', Focus: 'التركيز', Tasks: 'التاسكات', 'All tasks': 'كل التاسكات', Projects: 'المشاريع', Notes: 'النوتس',
  Finance: 'الفلوس', 'A project': 'مشروع', 'A note': 'نوت', Haus: 'هاوس',
};

/** A page's name is stored in English by the person's device; it is worded here for the screen. */
export const pageShown = (page: string): string => byLang(page, PAGE_AR[page] ?? page);

const PAGES: Record<string, string> = {
  '': 'Home', water: 'Water', pomodoro: 'Focus', work: 'Tasks', 'work/tasks': 'All tasks', 'work/projects': 'Projects',
  'work/sprints': 'Sprints', 'work/notes': 'Notes', finance: 'Finance',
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
  if (!presence) return tr('Offline');
  if (isOnline(presence.at, now)) return tr('Online · {page}', { page: pageShown(presence.page) });
  const at = new Date(presence.at);
  const day = at.toDateString() === now.toDateString() ? '' : `${at.toLocaleDateString(locale(), { day: 'numeric', month: 'short' })}, `;
  return tr('Offline · seen {when}', { when: `${day}${clock12(at)}` });
}

export const waterPercent = (glasses: number, goal: number = DEFAULT_WATER_GOAL): number => Math.round((Math.min(goal, Math.max(0, glasses)) / goal) * 100);

export function focusLine(p: Pick<Presence, 'focusRunning' | 'focusMode' | 'focusMinutes'>): string {
  const today = byLang(`${p.focusMinutes}m today`, `${arabicDuration(p.focusMinutes)} النهاردة`);
  if (!p.focusRunning) return `${tr('Not focusing')} · ${today}`;
  return `${p.focusMode === 'break' ? tr('On a break') : tr('Focusing now')} · ${today}`;
}

export const openedText = (page: string) => `Opened ${page}`;

/** The sentence for a press on something labelled `label`, or null when there is nothing to call it. */
export function pressedText(label: string, page: string): string | null {
  const clean = label.replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  return `Pressed “${clean.length > 60 ? `${clean.slice(0, 59)}…` : clean}” on ${page}`;
}

export function waterText(before: number, after: number, goal: number = DEFAULT_WATER_GOAL): string | null {
  if (after === before) return null;
  const now = `now ${after} of ${goal} (${waterPercent(after, goal)}%)`;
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
