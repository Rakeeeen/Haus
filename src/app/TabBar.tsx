import React, { useEffect, useState } from 'react';
import { TabStrip } from '@/ui/TabStrip';
import { ContextMenu } from '@/ui/ContextMenu';
import { useTabBar } from '@/app/useTabs';
import { tabMenu } from '@/app/tabMenu';
import { ProfileButton } from '@/shared/account/ProfileButton';
import { hasOverlayTitleBar } from '@/lib/desktopShell';

/** A ⌘-click on anything that leads somewhere opens it in a new tab: was ⌘ down for the click being handled? */
let commandHeld = false;
export const openInNewTab = (): boolean => commandHeld;

/** The tabs across the top of the Mac app's window (the website has the browser's own). */
export const TabBar: React.FC<{ name: string; photoUrl: string | null; navigate: (to: string) => void }> = ({ name, photoUrl, navigate }) => {
  const bar = useTabBar();
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const held = bar.tabs.find((tab) => tab.id === menu?.id);
  useEffect(() => {
    const note = (e: MouseEvent | KeyboardEvent) => { commandHeld = e.metaKey || e.ctrlKey; };
    const events = ['click', 'keydown', 'keyup'] as const;
    events.forEach((type) => window.addEventListener(type, note, true));
    return () => events.forEach((type) => window.removeEventListener(type, note, true));
  }, []);
  return (
    <div className="tab-bar sticky top-0 z-40 bg-paper">
      <TabStrip titleBar={hasOverlayTitleBar()} tabs={bar.tabs} active={bar.active} canBack={bar.canBack} canForward={bar.canForward}
        onSelect={bar.select} onMove={bar.move} onTear={bar.tear} onClose={bar.close} onNew={() => bar.open('/')} onStep={bar.stepBy}
        onMenu={(id, x, y) => setMenu({ id, x, y })}
        trailing={<ProfileButton name={name} photoUrl={photoUrl} size={32} onClick={() => navigate('settings')} />} />
      <ContextMenu compact at={menu && held ? menu : null} onClose={() => setMenu(null)} items={held ? tabMenu({
        pinned: held.pinned, only: bar.tabs.length === 1, pin: () => bar.pin(held.id), close: () => bar.close(held.id), closeOthers: () => bar.closeOthers(held.id),
      }) : []} />
    </div>
  );
};
