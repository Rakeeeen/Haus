// audit-disable-file index-key — a crumb is its depth in the path
import React from 'react';
import { IconArrowLeft as ArrowLeft, IconChevronRight as ChevronRight } from '@/ui/icons';
import { tr } from '@/lib/i18n';

export interface Crumb {
  label: string;
  /** A small mark before the words (a page's icon). */
  icon?: React.ReactNode;
  /** Where it goes when clicked (`home` for the home page); the last crumb has none. */
  to?: string;
}

const WORDS = 'font-mono-main text-[10px] uppercase tracking-[0.25em] font-bold';

/**
 * The way back at the top of every screen (`Home › Page`). With `compact`, a phone, which has no room for a long one, keeps
 * the last two, and the way back arrow moves onto the first of them.
 */
export const Breadcrumbs: React.FC<{ crumbs: readonly Crumb[]; navigate: (to: string) => void; compact?: boolean }> = ({ crumbs, navigate, compact = false }) => (
  <nav aria-label={tr('Breadcrumb')} className="flex flex-wrap items-center gap-2 max-sm:flex-nowrap min-w-0">
    {crumbs.map((crumb, i) => {
      const long = compact && crumbs.length > 3;
      const skipped = long && i < crumbs.length - 2 ? 'max-sm:hidden' : '';
      const phoneFirst = long && i === crumbs.length - 2;
      return (
      <React.Fragment key={`${i}-${crumb.label}`}>
        {i > 0 && <ChevronRight size={12} className={`shrink-0 text-ink-faint rtl:-scale-x-100 ${skipped} ${phoneFirst ? 'max-sm:hidden' : ''}`} />}
        {crumb.to !== undefined ? (
          <button type="button" onClick={() => navigate(crumb.to as string)} className={`flex items-center gap-2 text-ink-mute hover:text-ink transition-colors group ${compact ? 'sm:shrink-0 min-w-0' : 'shrink-0'} ${skipped}`}>
            {(i === 0 || phoneFirst) && <ArrowLeft size={16} className={`shrink-0 rtl:-scale-x-100 group-hover:-translate-x-0.5 rtl:group-hover:translate-x-0.5 transition-transform ${phoneFirst ? 'sm:hidden' : ''}`} />}
            {crumb.icon}
            <span dir="auto" className={`${WORDS} max-w-[16rem] truncate`}>{crumb.label}</span>
          </button>
        ) : (
          <span className="flex items-center gap-2 min-w-0 text-ink-mute">
            {crumb.icon}
            <span aria-current="page" dir="auto" className={`${WORDS} max-w-[20rem] truncate`}>{crumb.label}</span>
          </span>
        )}
      </React.Fragment>
      );
    })}
  </nav>
);
