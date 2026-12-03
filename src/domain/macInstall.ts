/**
 * Whether the site offers "Install for Mac" (the Mac app in `desktop/`): only on a Mac, not inside the app itself, and not
 * in a browser that has already signed the app in (the app always signs in through the browser, so that browser knows
 * the app is on this Mac). An iPad says "Macintosh" too, but it has a touch screen.
 */
export interface MacInstallInput {
  userAgent: string;
  maxTouchPoints: number;
  inApp: boolean;
  appKnown: boolean;
}

export function offersMacInstall({ userAgent, maxTouchPoints, inApp, appKnown }: MacInstallInput): boolean {
  const mac = /Macintosh|Mac OS X/.test(userAgent) && maxTouchPoints <= 1;
  return mac && !inApp && !appKnown;
}
