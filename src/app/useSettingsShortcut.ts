import { useEffect } from 'react';
import { onDesktopEvent } from '@/lib/desktopShell';

/** ⌘, (Ctrl+, elsewhere), and the Mac app's "Settings…", open the settings page. */
export function useSettingsShortcut(navigate: (to: string) => void): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.code !== 'Comma') return;
      e.preventDefault();
      navigate('settings');
    };
    window.addEventListener('keydown', onKey);
    const stop = onDesktopEvent('settings', () => navigate('settings'));
    return () => { window.removeEventListener('keydown', onKey); stop(); };
  }, [navigate]);
}
