/**
 * What is told when something breaks (SPEC 15.10): the error's own words and where it happened, with nothing a person typed
 * or anything that names them left in it.
 */
export interface Crash {
  message: string;
  stack: string;
  /** The screen, with ids taken out. */
  page: string;
}

/** A page opened before the last publish asking for a part that is no longer there: loading it again is the whole cure. */
const OLD_BUILD = /dynamically imported module|Importing a module script failed|Loading chunk/i;

export const isOldBuild = (error: unknown): boolean => OLD_BUILD.test(error instanceof Error ? error.message : String(error));

/** Errors that are nobody's fault and fix themselves: no network, a request given up, a page from before the last publish. */
const NOISE = [
  /ResizeObserver loop/i, /^Script error\.?$/i, /AbortError|aborted/i, /NotAllowedError|^Cancelled/i,
  /Failed to fetch|NetworkError|Load failed|client is offline|network-request-failed|ERR_INTERNET/i,
  OLD_BUILD,
];

export const isNoise = (message: string): boolean => NOISE.some((pattern) => pattern.test(message));

/** E-mails, links' queries and long ids or tokens out; then no longer than `most`. */
const scrub = (text: string, most: number): string =>
  text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '<email>')
    .replace(/\?[^\s):]*/g, '')
    .replace(/[A-Za-z0-9_-]{20,}/g, (word) => (/\d/.test(word) && /[A-Za-z]/.test(word) ? '<id>' : word))
    .slice(0, most);

const PAGES = new Set(['work', 'tasks', 'projects', 'sprints', 'activity', 'notes', 'pages', 'water', 'pomodoro', 'finance', 'health', 'shared', 's']);

/** The route of `hash` with anything that isn't a screen's name written as ":id". */
export const pageOf = (hash: string): string => {
  const parts = hash.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean);
  return parts.length ? parts.map((part) => (PAGES.has(part) ? part : ':id')).join('/') : 'home';
};

/** The first lines of a stack, each file by its name alone. */
const shortStack = (stack: string): string =>
  scrub(stack.split('\n').slice(0, 7).map((line) => line.replace(/(https?|file):\/\/[^\s)]*\//g, '')).join('\n'), 900);

/** The report for `error`, or null when it says nothing or is only noise. */
export function crashOf(error: unknown, hash: string, note = ''): Crash | null {
  const own = error instanceof Error ? `${error.name}: ${error.message}` : typeof error === 'string' ? error : '';
  const message = (error as { code?: string } | null)?.code ? `${own} [${(error as { code: string }).code}]` : own;
  if (!message || isNoise(message)) return null;
  return {
    message: scrub(note ? `${note} — ${message}` : message, 300),
    stack: error instanceof Error && error.stack ? shortStack(error.stack) : '',
    page: pageOf(hash),
  };
}
