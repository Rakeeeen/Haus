/** What a device is called where Hamed picks one out: those that open the money, those that broke. */
export function deviceName(userAgent: string, macApp: boolean): string {
  if (macApp) return 'Mac · Haus';
  const system = /iPhone/.test(userAgent) ? 'iPhone' : /iPad/.test(userAgent) ? 'iPad' : /Android/.test(userAgent) ? 'Android'
    : /Macintosh/.test(userAgent) ? 'Mac' : /Windows/.test(userAgent) ? 'Windows' : 'Linux';
  const browser = /Edg\//.test(userAgent) ? 'Edge' : /Chrome|CriOS/.test(userAgent) ? 'Chrome' : /Firefox|FxiOS/.test(userAgent) ? 'Firefox' : 'Safari';
  return `${system} · ${browser}`;
}
