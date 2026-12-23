import React from 'react';
import { CustomCursor } from '@/ui/CustomCursor';
import { CrashScreen } from '@/app/CrashScreen';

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
    if (!mayReload()) return;
    this.setState({ reloading: true });
    setTimeout(() => window.location.reload(), 1200);
  }

  render() {
    const { error, reloading } = this.state;
    if (error === null) return this.props.children;
    return (
      <>
        {/* Haus draws its own pointer and hides the system's: this screen stands where the app's cursor no longer is. */}
        <CustomCursor />
        <CrashScreen reloading={reloading} details={error instanceof Error ? error.message : String(error)} />
      </>
    );
  }
}
