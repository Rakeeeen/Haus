import React from 'react';
import { pageTitle } from '@/domain/work/pages';
import type { Page } from '@/domain/work/types';
import { IconButton } from '@/ui/Button';
import { PageIcon } from '@/shared/work/PageIcon';
import { IconPage, IconTrash2 } from '@/ui/icons';
import { Pressable } from '@/ui/Pressable';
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
 * With `onDelete`, a bin comes up at the row's end.
 */
export const PageLinks: React.FC<{ pages: readonly Page[]; onOpen: (id: string) => void; onDelete?: (page: Page) => void; details?: PageRowDetails }> = ({ pages, onOpen, onDelete, details = {} }) => (
  <ul className="flex flex-col">
    {pages.map((page) => {
      const trail = details.trail?.(page);
      const project = details.project?.(page);
      const count = details.inside?.(page) ?? 0;
      const edited = details.edited?.(page);
      return (
        <li key={page.id} className="group relative border-b border-ink/8 last:border-b-0">
          {/* A row that opens a page: a link in all but name, so it is a plain button with the row's own look. */}
          <Pressable onClick={() => onOpen(page.id)} aria-label={tr('Open {title}', { title: pageTitle(page) })} className="page-row" data-deletable={onDelete ? '' : undefined}>
            <span className="w-6 shrink-0 grid place-items-center">
              {page.icon ? <PageIcon value={page.icon} size={20} /> : <IconPage size={20} className="text-ink-mute" />}
            </span>
            <span className="min-w-0 flex-1">
              <span dir="auto" className="block text-[16px] font-semibold leading-6 truncate">{pageTitle(page)}</span>
              {trail && <span dir="auto" className="block text-[14px] leading-5 text-ink-mute truncate">{trail}</span>}
            </span>
            {/* Only what a row has to say is drawn, so the space between two of them is always the same. */}
            {(project || count > 0 || edited) && (
              <span className="flex items-center gap-6">
                {project && <span dir="auto" className="page-row-cell max-w-40 truncate">{project}</span>}
                {count > 0 && <span className="page-row-cell whitespace-nowrap">{tr('{n} inside', { n: count })}</span>}
                {edited && <span className="page-row-cell whitespace-nowrap">{edited}</span>}
              </span>
            )}
          </Pressable>
          {onDelete && (
            <span className="show-on-hover absolute inset-y-0 end-2 flex items-center">
              <IconButton tone="ghost" size="sm" aria-label={tr('Delete {title}', { title: pageTitle(page) })} data-tip={tr('Delete page')} onClick={() => onDelete(page)}>
                <IconTrash2 size={16} />
              </IconButton>
            </span>
          )}
        </li>
      );
    })}
  </ul>
);
