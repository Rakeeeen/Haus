import { reportCrash } from '@/data/reportCrash';

/** Everything that breaks outside React's own tree (that goes through `ErrorBoundary`). */
export function catchCrashes(): void {
  window.addEventListener('error', (event) => reportCrash(event.error ?? event.message));
  window.addEventListener('unhandledrejection', (event) => reportCrash(event.reason, 'Unhandled'));
}
