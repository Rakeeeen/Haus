import { desktopCall, isDesktopApp } from '@/lib/desktopShell';

/**
 * The computer's own banner, beside Haus's: the Mac app's (`desktop/src-tauri/src/notify.rs`), or the browser's once
 * allowed. Silent in both: Haus plays its own sound (lib/sound.ts).
 */
export type SystemBanners = 'on' | 'ask' | 'off';

export function systemBanners(): SystemBanners {
  if (isDesktopApp()) return 'on';
  if (typeof Notification === 'undefined') return 'off';
  return Notification.permission === 'granted' ? 'on' : Notification.permission === 'default' ? 'ask' : 'off';
}

export async function allowSystemBanners(): Promise<SystemBanners> {
  if (systemBanners() === 'ask') await Notification.requestPermission();
  return systemBanners();
}

/** Shown only while Haus isn't what the person is looking at: in front of them, its own card is enough. */
export function showSystemBanner(title: string, body: string): void {
  if (!document.hidden && document.hasFocus()) return;
  if (isDesktopApp()) { void desktopCall('notify', { title, body }).catch(() => {}); return; }
  if (systemBanners() === 'on') new Notification(title, { body, icon: '/icon-192.png', silent: true });
}
