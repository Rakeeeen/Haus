import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { openTab } from '@/domain/tabs';
import { newTabId, setTabs } from '@/lib/tabsStore';
import { openInNewTab } from '@/app/openInNewTab';
import { openSettings } from '@/lib/settingsDialog';

/**
 * How a screen goes somewhere: `'home'` or a path without its slash. A ⌘-click opens the place in a tab of its own.
 * `'settings'` (or `'settings/<section>'`) is a window over wherever you are, not a place.
 */
export function useNav(): (to: string, replace?: boolean) => void {
  const navigate = useNavigate();
  return useCallback((to: string, replace = false) => {
    const [first, at] = to.split('/');
    if (first === 'settings') { openSettings(at); return; }
    const path = to === 'home' ? '/' : `/${to}`;
    if (!replace && openInNewTab()) {
      setTabs((tabs) => openTab(tabs, path, newTabId()));
      navigate(path, { replace: true });
      return;
    }
    navigate(path, { replace });
  }, [navigate]);
}
