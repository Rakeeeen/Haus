import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { NAME } from '@/constants/brand';
import { useWork } from '@/data/useWork';
import type { CommentAuthor } from '@/data/usePageComments';
import { ancestorsOf, childrenOf, descendantsOf, pageTitle } from '@/domain/work/pages';
import type { Page } from '@/domain/work/types';
import { PageIcon } from '@/shared/work/PageIcon';
import { DeletePageModal } from '@/features/work/components/DeletePageModal';
import { docMenu } from '@/features/work/components/docMenu';
import { useDocProjects } from '@/features/work/useDocProjects';
import { useRememberPage } from '@/features/work/useRememberPage';
import { useRemovePage } from '@/features/work/useRemovePage';
import { DocFrame } from '@/features/work/components/DocFrame';
import { DocHead } from '@/features/work/components/DocHead';
import { NoteEditor } from '@/features/work/components/NoteEditor';
import { PageLinks } from '@/features/work/components/PageLinks';
import { useInlineComments } from '@/features/work/useInlineComments';
import { ShareModal } from '@/features/work/components/ShareModal';
import { linkedPageIds, type PageLinkHost } from '@/features/work/components/pageLinkNode';
import { shortDate } from '@/features/work/components/chips';
import { useSaveWhenIdle } from '@/features/work/useSaveWhenIdle';
import { tr } from '@/lib/i18n';

type Go = (to: string, replace?: boolean) => void;
const mark = (icon: string) => (icon ? <PageIcon value={icon} size={14} /> : undefined);
const CRUMBS = () => [{ label: tr('Home'), to: 'home' }, { label: tr('Pages'), to: 'work/pages' }];

/** A page, found by the address. Each page is its own `PageDoc` (keyed), so moving from a page to one inside it starts clean. */
export const PageView: React.FC<{ navigate: Go; me: CommentAuthor }> = ({ navigate, me }) => {
  const { id } = useParams<{ id: string }>();
  const { pages, ready, notesReady, loadNotes } = useWork();
  useEffect(() => { loadNotes(); }, [loadNotes]);
  // The same screen shows the next page: it starts at its top, as a page newly opened does.
  useLayoutEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior }); }, [id]);
  const page = pages.find((p) => p.id === id) ?? null;

  if (!page) {
    return (
      <DocFrame crumbs={CRUMBS()} navigate={navigate}>
        {ready && notesReady && <p className="font-sans-main text-[16px] text-ink-mute">{tr('There is no such page — it may have been deleted.')}</p>}
      </DocFrame>
    );
  }
  return <PageDoc key={page.id} page={page} navigate={navigate} me={me} />;
};

/**
 * One page, as Notion's: its icon and title, then its text — where a page inside it is a block like any other ("/" → Page).
 * The "…" menu holds its project, its width and deleting it. Every change is saved a moment after typing stops.
 */
const PageDoc: React.FC<{ page: Page; navigate: Go; me: CommentAuthor }> = ({ page, navigate, me }) => {
  const { pages, projects, addPage, updatePage, sharePage, unsharePage } = useWork();
  const [sharing, setSharing] = useState(false);
  const comments = useInlineComments(page.id, { me, canWrite: true, removesAll: true });
  const removeWithBlock = useRemovePage();
  useRememberPage(page);
  const { ordered, markUsed } = useDocProjects(projects);
  const [title, setTitle] = useState(page.title);
  const [deleting, setDeleting] = useState(false);
  useEffect(() => { document.title = `${NAME} — ${pageTitle({ title })}`; }, [title]);
  // An invited editor's new title shows here too, unless the title is being typed in at that moment.
  useEffect(() => { if (document.activeElement?.tagName !== 'TEXTAREA') setTitle(page.title); }, [page.title]);
  const { status, queue } = useSaveWhenIdle<{ title?: string; markdown?: string }>(page.id, updatePage);

  const byId = useMemo(() => new Map(pages.map((p) => [p.id, p])), [pages]);
  const host: PageLinkHost = {
    titleOf: (child) => byId.get(child)?.title ?? null,
    iconOf: (child) => byId.get(child)?.icon ?? '',
    open: (child) => navigate(`work/pages/${child}`),
    create: () => addPage(page.id, page.projectId),
  };

  const above = ancestorsOf(pages, page.id);
  const parent = above[above.length - 1];
  // A page inside this one whose block was taken out of the text still exists: it is listed under the text, not lost.
  const inText = linkedPageIds(page.markdown);
  const loose = childrenOf(pages, page.id).filter((child) => !inText.has(child.id));
  const hasInside = descendantsOf(pages, page.id).length > 0;
  const remove = async () => {
    await removeWithBlock(page);
    navigate(parent ? `work/pages/${parent.id}` : 'work/pages', true);
  };

  const saved = status === 'saving' ? tr('Saving…') : tr('Saved');
  const edited = page.updatedAt ? tr('Edited {when}', { when: shortDate(page.updatedAt.slice(0, 10)) }) : null;

  return (
    <DocFrame
      navigate={navigate}
      wide={!!page.wide}
      onShare={() => setSharing(true)}
      crumbs={[...CRUMBS(), ...above.map((p) => ({ label: pageTitle(p), icon: mark(p.icon), to: `work/pages/${p.id}` })), { label: pageTitle({ title }), icon: mark(page.icon) }]}
      status={[saved, edited].filter(Boolean).join(' · ')}
      actions={docMenu({
        projects: ordered, projectId: page.projectId, onProject: (projectId) => { markUsed(projectId); void updatePage(page.id, { projectId }); },
        wide: !!page.wide, onWide: (wide) => void updatePage(page.id, { wide }),
        deleteLabel: tr('Delete page'), onDelete: () => setDeleting(true),
      })}
    >
      <DocHead
        title={title}
        onTitle={(next) => { setTitle(next); queue({ title: next }); }}
        focusTitle={!page.title && !page.markdown}
        icon={{ value: page.icon, onChange: (icon) => updatePage(page.id, { icon }) }}
      />
      {comments.top}
      <NoteEditor markdown={page.markdown} pages={host} comments={comments.editor} onChange={(markdown) => queue({ markdown })} />
      {loose.length > 0 && (
        <section className="flex flex-col gap-1 mt-10">
          <h2 className="font-sans-main text-[14px] font-semibold text-ink-mute">{tr('Pages inside')}</h2>
          <PageLinks pages={loose} onOpen={host.open} />
        </section>
      )}
      {comments.layer}
      <ShareModal
        isOpen={sharing} onClose={() => setSharing(false)} page={page}
        onShare={(to, role) => sharePage(page, to, role)} onUnshare={(to) => unsharePage(page, to)}
      />
      <DeletePageModal isOpen={deleting} hasInside={hasInside} onClose={() => setDeleting(false)} onConfirm={() => void remove()} />
    </DocFrame>
  );
};
