import React, { useState } from 'react';
import type { Crumb } from '@/ui/PageHeader';
import { ContextMenu, type MenuItem } from '@/ui/ContextMenu';
import { IconButton } from '@/ui/Button';
import { IconChevronRight, IconMoreHorizontal } from '@/ui/icons';
import { usePlainPaper } from '@/ui/usePlainPaper';
import { tr } from '@/lib/i18n';

/**
 * The frame of a page you write on (a page, a note), as Notion's: flat paper, a thin bar along the top — the way back on one
 * side, and on the other how the page stands ("Saved · Edited …") and its "…" menu — and the page itself, wide, with no box and
 * no big title over it: the page's own title is its heading.
 */
export const DocFrame: React.FC<{
  crumbs: readonly Crumb[];
  navigate: (to: string) => void;
  /** A short line on how the page stands, beside the menu. */
  status?: string;
  /** What the "…" menu offers; none, no menu. */
  actions?: readonly MenuItem[];
  children: React.ReactNode;
}> = ({ crumbs, navigate, status, actions, children }) => {
  usePlainPaper();
  const [menuAt, setMenuAt] = useState<{ x: number; y: number } | null>(null);
  const openMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setMenuAt({ x: document.documentElement.dir === 'rtl' ? box.left : box.right, y: box.bottom + 6 });
  };

  return (
    <div className="min-h-screen text-ink font-sans-main flex flex-col">
      <div className="sticky top-0 z-30 bg-paper h-14 px-4 md:px-6 flex items-center justify-between gap-4">
        <nav aria-label={tr('Breadcrumb')} className="flex items-center gap-1 min-w-0 overflow-hidden">
          {crumbs.map((crumb, i) => (
            <React.Fragment key={`${i}-${crumb.label}`}>
              {i > 0 && <IconChevronRight size={12} className="shrink-0 text-ink-faint rtl:-scale-x-100" />}
              {crumb.to !== undefined ? (
                <button type="button" onClick={() => navigate(crumb.to as string)} className="doc-crumb shrink-0 max-w-[12rem] truncate hover:bg-ink/6 hover:text-ink">
                  {crumb.label}
                </button>
              ) : (
                <span aria-current="page" dir="auto" className="doc-crumb min-w-0 truncate text-ink">{crumb.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
        <div className="flex items-center gap-2 shrink-0">
          {status && <span className="max-sm:hidden font-sans-main text-[14px] text-ink-mute whitespace-nowrap">{status}</span>}
          {actions && actions.length > 0 && (
            <IconButton tone="ghost" size="sm" aria-label={tr('More')} data-tip={tr('More')} onClick={openMenu}>
              <IconMoreHorizontal size={18} />
            </IconButton>
          )}
        </div>
      </div>
      <main className="w-full max-w-[1100px] mx-auto px-6 md:px-16 pt-8 md:pt-16 pb-40 flex flex-col">{children}</main>
      {actions && <ContextMenu at={menuAt} items={actions} onClose={() => setMenuAt(null)} />}
    </div>
  );
};
