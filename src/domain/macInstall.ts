/**
 * Whether the site offers "Install for Mac" (the Mac app in `desktop/`): in a browser on a Mac only (it is a Mac app: on
 * Windows or a phone it wouldn't run), and not inside the app itself. An iPad says "Macintosh" too, but it has a touch
 * screen.
 */
export interface MacInstallInput {
  userAgent: string;
  maxTouchPoints: number;
  inApp: boolean;
}

export function offersMacInstall({ userAgent, maxTouchPoints, inApp }: MacInstallInput): boolean {
  const mac = /Macintosh|Mac OS X/.test(userAgent) && maxTouchPoints <= 1;
  return mac && !inApp;
}
