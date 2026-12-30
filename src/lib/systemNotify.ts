import { desktopCall, isDesktopApp } from '@/lib/desktopShell';

/**
 * The computer's own banner, beside Haus's: the Mac app's, or the browser's. A choice on each device (the Mac's own words
 * may not be in Haus's language): off in the Mac app until turned on; in a browser, asked about once (`shared` card in
 * app/BannerAsk) and on once the browser allows. Silent in both: Haus plays its own sound (lib/sound.ts).
 */
export type BannerState = 'unsupported' | 'blocked' | 'on' | 'off';

const KEY = 'haus_banners';
const choice = (): string | null => { try { return localStorage.getItem(KEY); } catch { return null; } };
const keep = (value: 'on' | 'off'): void => { try { localStorage.setItem(KEY, value); } catch { /* storage can be off */ } };

export function bannerState(): BannerState {
  if (isDesktopApp()) return choice() === 'on' ? 'on' : 'off';
  if (typeof Notification === 'undefined') return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  return Notification.permission === 'granted' && choice() !== 'off' ? 'on' : 'off';
}

/** Turns them on or off; turning them on in a browser asks it first, so call this from a press. */
export async function setBanners(on: boolean): Promise<BannerState> {
  if (on && !isDesktopApp() && typeof Notification !== 'undefined' && Notification.permission === 'default') await Notification.requestPermission();
  keep(on ? 'on' : 'off');
  return bannerState();
}

/** Whether a browser has yet to be asked about, by Haus or by itself. */
export const shouldAskForBanners = (): boolean =>
  !isDesktopApp() && typeof Notification !== 'undefined' && Notification.permission === 'default' && choice() === null;

export const declineBanners = (): void => keep('off');

/** Shown only while Haus isn't what the person is looking at: in front of them, its own card is enough. */
export function showSystemBanner(title: string, body: string): void {
  if (bannerState() !== 'on' || (!document.hidden && document.hasFocus())) return;
  if (isDesktopApp()) { void desktopCall('notify', { title, body }).catch(() => { /* Haus's own card has said it */ }); return; }
  new Notification(title, { body, icon: '/icon-192.png', silent: true });
}
