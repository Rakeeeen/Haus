import type { Page } from '@/domain/work/types';
import { tr } from '@/lib/i18n';
import { locale } from '@/lib/lang';

/** What marks a document of the notes' collection as a page. */
export const PAGE_KIND = 'page';

/** Is this document of the notes' collection a page (and not a note)? */
export const isPage = (raw: object): boolean => (raw as { kind?: unknown }).kind === PAGE_KIND;

/** A page's title, or what to call it while it has none. */
export const pageTitle = (page: Pick<Page, 'title'>): string => page.title.trim() || tr('Untitled');

/** When a page was last opened, as Home says it: today, yesterday, or the date. */
export function openedSaid(at: string, now: Date = new Date()): string {
  const day = (date: Date): number => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const ago = Math.round((day(now) - day(new Date(at))) / 86_400_000);
  if (ago <= 0) return tr('Today');
  return ago === 1 ? tr('Yesterday') : new Date(at).toLocaleDateString(locale(), { day: 'numeric', month: 'long' });
}

/** Fills what a page may lack, so the rest of the app can count on every field. */
export function normalizePage(raw: Partial<Page> & { id: string }): Page {
  return {
    id: raw.id, title: raw.title ?? '', icon: raw.icon ?? '', markdown: raw.markdown ?? '', parentId: raw.parentId ?? null,
    projectId: raw.projectId ?? null, createdAt: raw.createdAt ?? '', updatedAt: raw.updatedAt ?? '',
    ...(raw.wide ? { wide: true } : {}),
    ...(raw.guestEmails?.length ? { guests: raw.guests ?? {}, guestEmails: raw.guestEmails } : {}),
  };
}

/** A new empty page inside `parentId` (null: at the top), as it is written. */
export function blankPage(parentId: string | null, projectId: string | null = null, now: Date = new Date()): Omit<Page, 'id'> & { kind: typeof PAGE_KIND; viewerUids: string[]; editorUids: string[] } {
  const at = now.toISOString();
  // The reader lists are the notes' fields, empty: the notes' rules and readers expect them, and no guest is listed. A page made
  // inside another takes its project.
  return { kind: PAGE_KIND, title: '', icon: '', markdown: '', parentId, projectId, viewerUids: [], editorUids: [], createdAt: at, updatedAt: at };
}

/** The pages directly inside `parentId` (null: the top ones), in the order they were made — a page keeps its place. */
export function childrenOf(pages: readonly Page[], parentId: string | null): Page[] {
  const known = new Set(pages.map((p) => p.id));
  return pages
    // A page whose parent is gone stands at the top rather than vanishing.
    .filter((p) => (parentId === null ? p.parentId === null || !known.has(p.parentId) : p.parentId === parentId))
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : a.id.localeCompare(b.id)));
}

/** The pages above `id`, from the top one down to its parent (empty for a top page). Stops at a loop or a missing page. */
export function ancestorsOf(pages: readonly Page[], id: string): Page[] {
  const byId = new Map(pages.map((p) => [p.id, p]));
  const line: Page[] = [];
  const seen = new Set([id]);
  let at = byId.get(id)?.parentId ?? null;
  while (at && !seen.has(at) && byId.has(at)) {
    seen.add(at);
    line.unshift(byId.get(at)!);
    at = byId.get(at)!.parentId;
  }
  return line;
}

/** Every page inside `id`, however deep (not `id` itself): what goes with it when it is deleted. */
export function descendantsOf(pages: readonly Page[], id: string): Page[] {
  const found: Page[] = [];
  const seen = new Set([id]);
  const walk = (parent: string) => {
    for (const child of pages) {
      if (child.parentId !== parent || seen.has(child.id)) continue;
      seen.add(child.id);
      found.push(child);
      walk(child.id);
    }
  };
  walk(id);
  return found;
}

/** The pages that match a search (title or text) and a project ('' for any), newest change first. */
export function findPages(pages: readonly Page[], query: string, projectId: string): Page[] {
  const needle = query.trim().toLowerCase();
  return pages
    .filter((p) => !projectId || p.projectId === projectId)
    .filter((p) => !needle || p.title.toLowerCase().includes(needle) || p.markdown.toLowerCase().includes(needle))
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0));
}

/** The projects as a list to pick a page's (or a note's) from, in the order given, with "No project" first. */
export function projectChoices(projects: ReadonlyArray<{ id: string; name: string }>): Array<{ value: string; label: string }> {
  return [{ value: '', label: tr('No project') }, ...projects.map((p) => ({ value: p.id, label: p.name }))];
}

/** A page's text without the block of page `id` (a page deleted from inside it). */
export const dropPageLink = (markdown: string, id: string): string =>
  markdown.replace(new RegExp(`^\\[[^\\]\\n]*\\]\\(haus-page:${id}\\)[ \\t]*(?:\\n|$)`, 'gm'), '').replace(/\n{3,}/g, '\n\n').trim();
