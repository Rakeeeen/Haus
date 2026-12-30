// Tells the Worker what broke (SPEC 15.10). It keeps one record per kind of failure and lets Hamed know on Slack. What
// can't be sent (no network, nobody signed in yet) waits on the device for the next chance.
import { auth } from '@/data/firebase';
import { crashOf, type Crash } from '@/domain/crash';
import { deviceName } from '@/domain/deviceName';
import { isDesktopApp } from '@/lib/desktopShell';

const WORKER_URL = import.meta.env.VITE_WORKER_URL as string | undefined;
const WAITING = 'haus_crashes';
/** At most this many are told in one sitting, so a failure that repeats is not a flood. */
const MOST = 5;

type Report = Crash & { device: string; build: string; at: string };

const told = new Set<string>();
let sending = false;

const waiting = (): Report[] => {
  try { return JSON.parse(window.localStorage.getItem(WAITING) ?? '[]') as Report[]; } catch { return []; }
};
const keep = (reports: Report[]) => {
  try { window.localStorage.setItem(WAITING, JSON.stringify(reports.slice(-MOST))); } catch { /* no room: it is only a report */ }
};

/** The published bundle's name: which version of Haus this is. */
const build = () => document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src.split('/').pop() ?? 'dev';

/** Sends what is waiting; what the Worker doesn't take stays for later. */
export async function sendCrashes(): Promise<void> {
  if (sending || !WORKER_URL || !auth.currentUser) return;
  sending = true;
  try {
    const token = await auth.currentUser.getIdToken();
    for (const report of waiting()) {
      const response = await fetch(`${WORKER_URL.replace(/\/+$/, '')}/crash`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(report) });
      if (!response.ok && response.status >= 500) break;
      keep(waiting().filter((r) => r.at !== report.at || r.message !== report.message));
    }
  } catch {
    /* offline: they wait */
  } finally {
    sending = false;
  }
}

/** Notes a failure, once per kind per sitting. Never throws: reporting must not break anything itself. */
export function reportCrash(error: unknown, note = ''): void {
  try {
    const crash = crashOf(error, window.location.hash, note);
    if (!crash || told.has(crash.message) || told.size >= MOST) return;
    told.add(crash.message);
    keep([...waiting(), { ...crash, device: deviceName(navigator.userAgent, isDesktopApp()), build: build(), at: new Date().toISOString() }]);
    void sendCrashes();
  } catch {
    /* nothing to do about a failing report */
  }
}
