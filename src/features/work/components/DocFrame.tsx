import React, { useState } from 'react';
import { Breadcrumbs, type Crumb } from '@/ui/Breadcrumbs';
import { ContextMenu, type MenuItem } from '@/ui/ContextMenu';
import { IconButton } from '@/ui/Button';
import { PageFrame } from '@/ui/PageFrame';
import { usePlainPaper } from '@/ui/usePlainPaper';
import { IconMoreHorizontal } from '@/ui/icons';
import { tr } from '@/lib/i18n';

/**
 * The frame of a page you write on (a page, a note): every screen's margins and way back, with its "…" menu across from it
 * (sharing, the page's settings, and how it stands: "Saved · Edited …"), and the page itself with no box.
 * It is read in the same column as every screen, the way back above it, or across the whole width (`wide`), everything moving out.
 */
export const DocFrame: React.FC<{
  crumbs: readonly Crumb[];
  navigate: (to: string) => void;
  /** A short line on how the page stands, at the foot of the menu. */
  status?: string;
  /** What the "…" menu offers; none, no menu. */
  actions?: readonly MenuItem[];
  wide?: boolean;
  /** A page that can be shared with people: "Share" in the menu opens who is on it. */
  onShare?: () => void;
  children: React.ReactNode;
}> = ({ crumbs, navigate, status, actions = [], wide = false, onShare, children }) => {
  usePlainPaper();
  const [menuAt, setMenuAt] = useState<{ x: number; y: number } | null>(null);
  const openMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setMenuAt((open) => (open ? null : { x: document.documentElement.dir === 'rtl' ? box.left : box.right, y: box.bottom + 6 }));
  };
  const column = 'w-full mx-auto max-w-page';
  const items: MenuItem[] = [
    ...(onShare ? [{ kind: 'item', label: tr('Share'), onSelect: onShare } as const] : []),
    ...actions,
    ...(status ? [{ kind: 'separator' } as const, { kind: 'note', label: status } as const] : []),
  ];

  return (
    <PageFrame wide={wide}>
      <div className={`${column} min-h-10 flex items-center justify-between gap-4`}>
        <Breadcrumbs crumbs={crumbs} navigate={navigate} compact />
        {items.length > 0 && (
          <IconButton
            tone="ghost" size="md" className="shrink-0" aria-label={tr('More')} data-tip={tr('More')} aria-expanded={!!menuAt}
            // The press stays here, or the menu would count it as a press elsewhere, close, and be opened again by the click.
            onMouseDown={(e) => e.stopPropagation()} onClick={openMenu}
          >
            <IconMoreHorizontal size={20} />
          </IconButton>
        )}
      </div>
      <main className={`${column} pt-6 md:pt-12 pb-24 flex flex-col`}>{children}</main>
      <ContextMenu at={menuAt} items={items} onClose={() => setMenuAt(null)} />
    </PageFrame>
  );
};
