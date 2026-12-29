import React, { useEffect, useMemo, useState } from 'react';
import { NAME } from '@/constants/brand';
import { useWork } from '@/data/useWork';
import { ancestorsOf, childrenOf, descendantsOf, findPages, pageTitle } from '@/domain/work/pages';
import type { Page } from '@/domain/work/types';
import { Button } from '@/ui/Button';
import { FilterSelect } from '@/ui/FilterSelect';
import { SearchField } from '@/ui/SearchField';
import { IconPlus as Plus } from '@/ui/icons';
import { DeletePageModal } from '@/features/work/components/DeletePageModal';
import { PageLinks } from '@/features/work/components/PageLinks';
import { PageRequests } from '@/features/work/components/PageRequests';
import { useRemovePage } from '@/features/work/useRemovePage';
import { WorkLoading } from '@/features/work/components/WorkLoading';
import { WorkShell } from '@/features/work/components/WorkShell';
import { shortDate } from '@/features/work/components/chips';
import { tr } from '@/lib/i18n';

/**
 * Hamed's pages, as a Notion database lists them: one row of tools (the search, which project, a new page), then the top pages
 * as rows across the whole width. A search or a project shows every page that fits, however deep, with where it lives.
 */
export const Pages: React.FC<{ navigate: (to: string) => void }> = ({ navigate }) => {
  const { pages, projects, ready, notesReady, loadNotes, addPage } = useWork();
  useEffect(() => { loadNotes(); }, [loadNotes]);
  useEffect(() => { document.title = `${NAME} — ${tr('Pages')}`; }, []);
  const [query, setQuery] = useState('');
  const [project, setProject] = useState('');
  const [deleting, setDeleting] = useState<Page | null>(null);
  const removePage = useRemovePage();

  const open = (id: string) => navigate(`work/pages/${id}`);
  const create = () => open(addPage(null, project || null));
  const looking = !!query.trim() || !!project;
  const shown = looking ? findPages(pages, query, project) : childrenOf(pages, null);
  const names = useMemo(() => new Map(projects.map((p) => [p.id, p.name])), [projects]);
  const used = projects.filter((p) => pages.some((page) => page.projectId === p.id)).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <WorkShell navigate={navigate} crumbs={[{ label: tr('Home'), to: 'home' }, { label: tr('Pages') }]} title={tr('Pages')}>
      <div className="spring-group phone-grid flex flex-wrap items-center gap-3">
        <SearchField wide value={query} onChange={setQuery} label={tr('Search pages')} placeholder={tr('Search pages')} />
        {used.length > 0 && (
          <FilterSelect
            label={tr('Project')} value={project} onChange={setProject} triggerClassName="max-sm:w-full"
            options={[{ value: '', label: tr('All projects') }, ...used.map((p) => ({ value: p.id, label: p.name }))]}
          />
        )}
        <Button onClick={create}><Plus size={16} />{tr('New page')}</Button>
      </div>
      <PageRequests />
      {!(ready && notesReady) ? (
        <WorkLoading />
      ) : shown.length === 0 ? (
        <p className="font-sans-main text-[16px] text-ink-mute py-16 text-center">{pages.length === 0 ? tr('No pages yet.') : tr('Nothing found.')}</p>
      ) : (
        <PageLinks
          pages={shown}
          onOpen={open}
          onDelete={setDeleting}
          details={{
            // A page found deep down says where it lives.
            trail: looking ? (p) => ancestorsOf(pages, p.id).map(pageTitle).join(' › ') || null : undefined,
            project: (p) => (p.projectId ? names.get(p.projectId) ?? null : null),
            inside: (p) => childrenOf(pages, p.id).length,
            edited: (p) => (p.updatedAt ? shortDate(p.updatedAt.slice(0, 10)) : null),
          }}
        />
      )}
      <DeletePageModal
        isOpen={!!deleting}
        hasInside={!!deleting && descendantsOf(pages, deleting.id).length > 0}
        onClose={() => setDeleting(null)}
        onConfirm={() => { if (deleting) void removePage(deleting); setDeleting(null); }}
      />
    </WorkShell>
  );
};
