import { useSyncExternalStore } from 'react';

/** Whether the settings window is open, and on which section: opened from the picture, ⌘, or a notification's link. */
let section: string | null = null;
const listeners = new Set<() => void>();

const show = (next: string | null) => {
  section = next;
  listeners.forEach((listener) => listener());
};

export const openSettings = (at = 'account'): void => show(at);
export const closeSettings = (): void => show(null);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

/** The open section, or null while the window is closed. */
export const useSettingsSection = (): string | null => useSyncExternalStore(subscribe, () => section);
