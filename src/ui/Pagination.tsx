import React from 'react';
import { IconButton } from '@/ui/Button';
import { IconArrowLeft, IconChevronRight } from '@/ui/icons';

/** Moving through a list page by page: back, where you are, forward. Nothing when it all fits on one. */
export const Pagination: React.FC<{ page: number; pages: number; onPage: (page: number) => void; back: string; forward: string; where: string }> = ({ page, pages, onPage, back, forward, where }) => {
  if (pages < 2) return null;
  return (
    <nav className="flex items-center justify-center gap-4">
      <IconButton size="sm" tone="outline" aria-label={back} disabled={page === 0} onClick={() => onPage(page - 1)}><IconArrowLeft size={14} className="rtl:-scale-x-100" /></IconButton>
      <span className="min-w-16 text-center text-[14px] text-ink-mute tabular-nums">{where}</span>
      <IconButton size="sm" tone="outline" aria-label={forward} disabled={page === pages - 1} onClick={() => onPage(page + 1)}><IconChevronRight size={14} className="rtl:-scale-x-100" /></IconButton>
    </nav>
  );
};
