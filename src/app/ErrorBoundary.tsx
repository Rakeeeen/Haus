import React from 'react';
import { CrashScreen } from '@/app/CrashScreen';
import { reportCrash } from '@/data/reportCrash';
import { isOldBuild } from '@/domain/crash';
import { Spinner } from '@/ui/Spinner';

interface State {
  error: unknown;
  /** Reloading by itself in a moment. */
  reloading: boolean;
}

const RELOAD_GUARD_KEY = 'rakeeen_last_crash_reload';

/** Whether the last reload this boundary made by itself was long enough ago to make another: a crash that repeats mustn't loop. */
function mayReload(now: number = Date.now()): boolean {
  try {
    if (now - Number(sessionStorage.getItem(RELOAD_GUARD_KEY) || 0) <= 20_000) return false;
    sessionStorage.setItem(RELOAD_GUARD_KEY, String(now));
  } catch {
    /* no storage: reload once is still worth it */
  }
  return true;
}

/**
 * Catches any render/runtime error in the tree so a transient failure (e.g. a wedged Firestore client) shows a recoverable
 * screen instead of a blank page. Reloads once by itself; after that it waits to be asked.
 */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null, reloading: false };

  static getDerivedStateFromError(error: unknown): Partial<State> {
    return { error };
  }

  componentDidCatch(error: unknown, info: unknown) {
    console.error('[ErrorBoundary]', error, info);
    reportCrash(error, 'The screen crashed');
    if (!mayReload()) return;
    this.setState({ reloading: true });
    setTimeout(() => window.location.reload(), 1200);
  }

  render() {
    const { error, reloading } = this.state;
    if (error === null) return this.props.children;
    // After a publish it is only an old page being brought up to date: nothing broke, so nothing is said to have.
    if (reloading && isOldBuild(error)) return <div className="min-h-screen bg-paper grid place-items-center"><Spinner tone="ink" /></div>;
    return <CrashScreen reloading={reloading} details={error instanceof Error ? error.message : String(error)} />;
  }
}
