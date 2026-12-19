import React, { useState } from 'react';
import { Breadcrumbs, type Crumb } from '@/ui/Breadcrumbs';
import { ContextMenu, type MenuItem } from '@/ui/ContextMenu';
import { IconButton } from '@/ui/Button';
import { PageFrame } from '@/ui/PageFrame';
import { usePlainPaper } from '@/ui/usePlainPaper';
import { IconMoreHorizontal } from '@/ui/icons';
import { tr } from '@/lib/i18n';

/**
 * The frame of a page you write on (a page, a note): every screen's margins and way back, with how the page stands
 * ("Saved · Edited …") and its "…" menu across from it, and the page itself with no box — its own title is its heading.
 * It is read in the same column as every screen, the way back above it, or across the whole width (`wide`), everything moving out.
 */
export const DocFrame: React.FC<{
  crumbs: readonly Crumb[];
  navigate: (to: string) => void;
  /** A short line on how the page stands, beside the menu. */
  status?: string;
  /** What the "…" menu offers; none, no menu. */
  actions?: readonly MenuItem[];
  wide?: boolean;
  children: React.ReactNode;
}> = ({ crumbs, navigate, status, actions, wide = false, children }) => {
  usePlainPaper();
  const [menuAt, setMenuAt] = useState<{ x: number; y: number } | null>(null);
  const openMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setMenuAt({ x: document.documentElement.dir === 'rtl' ? box.left : box.right, y: box.bottom + 6 });
  };
  const column = `w-full mx-auto ${wide ? '' : 'max-w-page'}`;

  return (
    <PageFrame>
      <div className={`${column} min-h-10 flex items-center justify-between gap-4`}>
        <Breadcrumbs crumbs={crumbs} navigate={navigate} compact />
        <div className="flex items-center gap-2 shrink-0">
          {status && <span className="max-sm:hidden font-sans-main text-[14px] text-ink-mute whitespace-nowrap">{status}</span>}
          {actions && actions.length > 0 && (
            <IconButton tone="ghost" size="md" aria-label={tr('More')} data-tip={tr('More')} onClick={openMenu}>
              <IconMoreHorizontal size={20} />
            </IconButton>
          )}
        </div>
      </div>
      <main className={`${column} pt-6 md:pt-12 pb-24 flex flex-col`}>{children}</main>
      {actions && <ContextMenu at={menuAt} items={actions} onClose={() => setMenuAt(null)} />}
    </PageFrame>
  );
};
