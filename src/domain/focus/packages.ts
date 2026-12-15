import { breakMinutesFor } from '@/domain/focus/session';
import { tr } from '@/lib/i18n';

/**
 * How a session is run. `free` is the open one: 25 minutes, then overtime until a break is asked for, the break a fifth of what
 * was focused. A package is fixed: when its focus runs out the session is logged and its break starts by itself.
 * The Discord bot mirrors this (backend/src/lib/timer.js).
 */
export const FOCUS_PACKAGES = [
  { id: 'free', label: tr('Free'), focusMinutes: 25, breakMinutes: null },
  { id: '25-5', label: '25/5', focusMinutes: 25, breakMinutes: 5 },
  { id: '45-15', label: '45/15', focusMinutes: 45, breakMinutes: 15 },
  { id: '90-20', label: '90/20', focusMinutes: 90, breakMinutes: 20 },
] as const;

export type FocusPackage = (typeof FOCUS_PACKAGES)[number];
export type PackageId = FocusPackage['id'];
export const PACKAGE_IDS: readonly PackageId[] = FOCUS_PACKAGES.map((p) => p.id);

/** The package with that id; `free` for anything else (a checkpoint written before packages existed). */
export const packageOf = (id: unknown): FocusPackage => FOCUS_PACKAGES.find((p) => p.id === id) ?? FOCUS_PACKAGES[0];

/** The break after `focusedMinutes`: a package's own, shortened in proportion when it was stopped early. */
export function packageBreakMinutes(pkg: FocusPackage, focusedMinutes: number): number {
  if (pkg.breakMinutes === null) return breakMinutesFor(focusedMinutes);
  const share = Math.min(1, focusedMinutes / pkg.focusMinutes);
  return Math.max(1, Math.round(pkg.breakMinutes * share));
}
