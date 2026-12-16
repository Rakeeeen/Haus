import React from 'react';
import { pageTitle } from '@/domain/work/pages';
import type { Page } from '@/domain/work/types';
import { IconPage } from '@/ui/icons';
import { tr } from '@/lib/i18n';

/** What a row can say beside a page's title; each is left out when not given. */
export interface PageRowDetails {
  /** Where a page found by a search lives (its pages above). */
  trail?: (page: Page) => string | null;
  project?: (page: Page) => string | null;
  /** How many pages are inside it. */
  inside?: (page: Page) => number;
  edited?: (page: Page) => string | null;
}

/**
 * Pages as rows of a list, as a Notion database lists them: the whole row (as wide as the list) is the link and lights up under
 * the pointer — the page's icon and title, then, on a wide screen, its project, how many pages it holds and when it last changed.
 */
export const PageLinks: React.FC<{ pages: readonly Page[]; onOpen: (id: string) => void; details?: PageRowDetails }> = ({ pages, onOpen, details = {} }) => (
  <ul className="flex flex-col">
    {pages.map((page) => {
      const trail = details.trail?.(page);
      const project = details.project?.(page);
      const count = details.inside?.(page) ?? 0;
      const edited = details.edited?.(page);
      return (
        <li key={page.id} className="border-b border-ink/8 last:border-b-0">
          {/* A row that opens a page: a link in all but name, so it is a plain button with the row's own look. */}
          <button type="button" onClick={() => onOpen(page.id)} aria-label={tr('Open {title}', { title: pageTitle(page) })} className="page-row">
            {page.icon
              ? <span aria-hidden className="w-6 shrink-0 text-center text-[20px] leading-none">{page.icon}</span>
              : <IconPage size={20} className="w-6 shrink-0 text-ink-mute" />}
            <span className="min-w-0 flex-1">
              <span dir="auto" className="block text-[16px] font-semibold leading-6 truncate">{pageTitle(page)}</span>
              {trail && <span dir="auto" className="block text-[14px] leading-5 text-ink-mute truncate">{trail}</span>}
            </span>
            {details.project && <span dir="auto" className="page-row-cell w-44 truncate">{project ?? ''}</span>}
            {details.inside && <span className="page-row-cell w-24">{count > 0 ? tr('{n} inside', { n: count }) : ''}</span>}
            {details.edited && <span className="page-row-cell w-28">{edited ?? ''}</span>}
          </button>
        </li>
      );
    })}
  </ul>
);
