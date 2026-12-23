import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { NAME } from '@/constants/brand';
import { useSharedPages } from '@/data/sharedPages';
import type { CommentAuthor } from '@/data/usePageComments';
import { ancestorsOf, childrenOf, pageTitle } from '@/domain/work/pages';
import { canComment, canEditShared, findShared, roleOnPage } from '@/domain/work/pageShare';
import type { Page } from '@/domain/work/types';
import { DocFrame } from '@/features/work/components/DocFrame';
import { DocHead } from '@/features/work/components/DocHead';
import { NoteEditor } from '@/features/work/components/NoteEditor';
import { PageIcon } from '@/features/work/components/PageIcon';
import { PageLinks } from '@/features/work/components/PageLinks';
import { linkedPageIds, type PageLinkHost } from '@/features/work/components/pageLinkNode';
import { useSaveWhenIdle } from '@/features/work/useSaveWhenIdle';
import { useInlineComments } from '@/features/work/useInlineComments';
import type { MenuItem } from '@/ui/ContextMenu';
import { tr } from '@/lib/i18n';
import { currentLang, LANGS, setLang, type Lang } from '@/lib/lang';

type Save = (id: string, patch: Partial<Pick<Page, 'title' | 'markdown' | 'icon'>>) => Promise<void>;
type Person = CommentAuthor;
const mark = (icon: string) => (icon ? <PageIcon value={icon} size={14} /> : undefined);

/** One shared page as an invited person has it: written on only by an editor, commented on by a commenter or an editor. */
const SharedDoc: React.FC<{
  page: Page; pages: readonly Page[]; person: Person; save: Save; open: (id: string) => void; menu: readonly MenuItem[];
}> = ({ page, pages, person, save, open, menu }) => {
  const role = roleOnPage(page, person.email);
  const editable = canEditShared(role);
  const [title, setTitle] = useState(page.title);
  useEffect(() => { document.title = `${NAME} — ${pageTitle({ title })}`; }, [title]);
  const { status, queue } = useSaveWhenIdle<{ title?: string; markdown?: string }>(page.id, save);
  const byId = useMemo(() => new Map(pages.map((p) => [p.id, p])), [pages]);
  const host: PageLinkHost = { titleOf: (id) => byId.get(id)?.title ?? null, iconOf: (id) => byId.get(id)?.icon ?? '', open };
  const above = ancestorsOf(pages, page.id);
  const inText = linkedPageIds(page.markdown);
  const comments = useInlineComments(page.id, { me: person, canWrite: canComment(role) });
  const loose = childrenOf(pages, page.id).filter((child) => !inText.has(child.id));

  return (
    <DocFrame
      navigate={(to) => open(to)} wide={!!page.wide} actions={menu}
      crumbs={[...above.map((p) => ({ label: pageTitle(p), icon: mark(p.icon), to: p.id })), { label: pageTitle({ title }), icon: mark(page.icon) }]}
      status={editable ? (status === 'saving' ? tr('Saving…') : tr('Saved')) : role === 'comment' ? tr('Can comment') : tr('Read only')}
    >
      <DocHead
        title={title} editable={editable}
        onTitle={(next) => { setTitle(next); queue({ title: next }); }}
        icon={{ value: page.icon, onChange: (icon) => void save(page.id, { icon }) }}
      />
      {comments.top}
      <NoteEditor markdown={page.markdown} editable={editable} pages={host} comments={comments.editor} onChange={(markdown) => queue({ markdown })} />
      {loose.length > 0 && <div className="mt-10"><PageLinks pages={loose} onOpen={open} /></div>}
      {comments.layer}
    </DocFrame>
  );
};

/**
 * Everything an invited person has of Haus: the pages shared with their e-mail. `link` says which one was asked for;
 * without it (or if it isn't theirs) they get the first. `nothing` is what shows when nothing is shared with them.
 */
export const SharedPageView: React.FC<{
  link: { id?: string; code?: string };
  person: Person;
  open: (id: string) => void;
  onSignOut: () => void;
  nothing: React.ReactNode;
}> = ({ link, person, open, onSignOut, nothing }) => {
  const { pages, ready, save } = useSharedPages(person.email);
  useLayoutEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior }); }, [link.id, link.code]);
  if (!ready) return null;
  const tops = childrenOf(pages, null);
  const page = findShared(pages, link) ?? tops[0];
  if (!page) return <>{nothing}</>;

  const others: MenuItem[] = tops.length > 1 ? tops.map((p) => ({ kind: 'item', label: pageTitle(p), onSelect: () => open(p.id) })) : [];
  // Haus's own words only: what is written on the page stays in the language it was written in.
  const language: MenuItem = {
    kind: 'submenu', label: tr('Language'), value: LANGS.find((l) => l.value === currentLang())?.label,
    options: LANGS.map((l) => ({ ...l, active: l.value === currentLang() })),
    onPick: (value) => { if (value !== currentLang()) setLang(value as Lang); },
  };
  const menu: MenuItem[] = [...others, ...(others.length ? [{ kind: 'separator' } as const] : []), language, { kind: 'item', label: tr('Sign out'), onSelect: onSignOut }];
  return <SharedDoc key={page.id} page={page} pages={pages} person={person} save={save} open={open} menu={menu} />;
};
