import React from 'react';
import type { LastPage } from '@/data/useLastPage';
import { openedSaid, pageTitle } from '@/domain/work/pages';
import { BigCardHeader } from '@/features/home/components/BigCardTitle';
import { CardFoot } from '@/features/home/components/CardFoot';
import { PagesVector } from '@/features/home/components/visuals';
import { PageIcon } from '@/shared/work/PageIcon';
import { ListRow } from '@/ui/ListRow';
import { PAGE_ICON } from '@/ui/sketchIcons.data';
import { tr } from '@/lib/i18n';

const STRIP = '!rounded-box !px-4 !py-2 border border-ink/10 !bg-ink/5 hover:!bg-ink/10 !gap-3 text-start';

/** The big card's body for Pages: the one opened last, a press away; the card itself goes to them all. */
export const PagesCardBody: React.FC<{ last: LastPage | null; onOpen: (id: string) => void }> = ({ last, onOpen }) => (
  <div className="flex-1 flex flex-col justify-between gap-6">
    <BigCardHeader title={tr('PAGES')} drawing={PAGE_ICON} icon={(size) => <PagesVector size={size} />} />
    <div className="max-sm:flex-1 flex flex-col justify-center">
    {last ? (
      <ListRow onClick={(e) => { e.stopPropagation(); onOpen(last.id); }} className={STRIP}>
        <span className="grid place-items-center w-8 h-8 shrink-0 text-ink">{last.icon ? <PageIcon value={last.icon} size={22} /> : <PagesVector size={26} />}</span>
        <span dir="auto" className="min-w-0 truncate text-[16px] font-bold leading-normal">{pageTitle(last)}</span>
        <span className="ms-auto shrink-0 text-[14px] text-ink-mute leading-normal">{openedSaid(last.at)}</span>
      </ListRow>
    ) : (
      <p className="text-[18px] font-semibold text-ink-soft max-sm:text-center">{tr('No pages yet.')}</p>
    )}
    </div>
    <CardFoot label={tr('All pages')} />
  </div>
);
