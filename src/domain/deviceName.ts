/** What a device is called where Hamed picks one out: those that open the money, those that broke. */
export function deviceName(userAgent: string, macApp: boolean): string {
  if (macApp) return 'Mac · Haus';
  const system = /iPhone/.test(userAgent) ? 'iPhone' : /iPad/.test(userAgent) ? 'iPad' : /Android/.test(userAgent) ? 'Android'
    : /Macintosh/.test(userAgent) ? 'Mac' : /Windows/.test(userAgent) ? 'Windows' : 'Linux';
  const browser = /Edg\//.test(userAgent) ? 'Edge' : /Chrome|CriOS/.test(userAgent) ? 'Chrome' : /Firefox|FxiOS/.test(userAgent) ? 'Firefox' : 'Safari';
  return `${system} · ${browser}`;
}

/**
 * Whether this is an iPhone that knows its owner by the face. There is nothing to ask, so it is read off the screen: every
 * iPhone with Face ID is at least 812 points long, and those with a home button (Touch ID) are 736 at most.
 */
export const hasFaceId = (userAgent: string, longSide: number): boolean => /iPhone/.test(userAgent) && longSide >= 812;
