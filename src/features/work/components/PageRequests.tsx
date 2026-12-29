import React, { useState } from 'react';
import { useWork } from '@/data/useWork';
import { usePageRequests, type PageRequest } from '@/data/pageRequests';
import { findShared, type PageRole } from '@/domain/work/pageShare';
import { pageTitle } from '@/domain/work/pages';
import type { Page } from '@/domain/work/types';
import { Button } from '@/ui/Button';
import { SelectMenu } from '@/ui/SelectMenu';
import { PAGE_ROLES } from '@/features/work/components/pageRoles';
import { tr } from '@/lib/i18n';

const Ask: React.FC<{ request: PageRequest; page: Page; onDone: () => void }> = ({ request, page, onDone }) => {
  const { sharePage } = useWork();
  const [role, setRole] = useState<PageRole>('read');
  const [busy, setBusy] = useState(false);
  const allow = async () => {
    setBusy(true);
    try { await sharePage(page, request.email, role); onDone(); } finally { setBusy(false); }
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-ink/6 last:border-b-0">
      <p dir="auto" className="font-sans-main text-[16px] min-w-0">
        <bdi className="font-bold">{request.name || request.email}</bdi> <bdi dir="ltr" className="text-ink-mute text-[14px]">{request.email}</bdi> {tr('asks to see')} <span className="font-bold">“{pageTitle(page)}”</span>
      </p>
      <div className="spring-group flex items-center gap-2 shrink-0">
        <div className="w-32"><SelectMenu ariaLabel={tr('What they may do')} value={role} options={[...PAGE_ROLES]} onChange={(next) => setRole(next as PageRole)} /></div>
        <Button size="sm" onClick={allow} disabled={busy}>{tr('Allow')}</Button>
        <Button size="sm" tone="outline" onClick={onDone} disabled={busy}>{tr('Decline')}</Button>
      </div>
    </div>
  );
};

/** Who asked to see one of the pages, from its link. A link to a page that no longer is, is not shown. */
export const PageRequests: React.FC = () => {
  const { pages } = useWork();
  const { requests, dismiss } = usePageRequests();
  const open = requests.flatMap((request) => {
    const page = findShared(pages, { code: request.code });
    return page ? [{ request, page }] : [];
  });
  if (open.length === 0) return null;
  return (
    <section aria-label={tr('Requests to see a page')} className="card !p-0 overflow-hidden">
      {open.map(({ request, page }) => <Ask key={request.uid} request={request} page={page} onDone={() => dismiss(request.uid)} />)}
    </section>
  );
};
