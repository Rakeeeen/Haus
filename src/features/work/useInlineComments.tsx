import React, { useCallback, useMemo, useState } from 'react';
import { usePageComments, type CommentAuthor } from '@/data/usePageComments';
import { threadKey, threadsOf, type CommentAnchor } from '@/domain/work/commentAnchor';
import type { PageComment } from '@/domain/work/pageShare';
import { CommentPopover } from '@/features/work/components/comments/CommentPopover';
import { PageDiscussion } from '@/features/work/components/comments/PageDiscussion';
import { tr } from '@/lib/i18n';
import { Pressable } from '@/ui/Pressable';

/** What the editor is given to show a page's comments and to start one. */
export interface EditorComments {
  threads: ReturnType<typeof threadsOf>;
  active: string | null;
  canWrite: boolean;
  open: (key: string, at: DOMRect) => void;
  compose: (anchor: CommentAnchor, at: DOMRect) => void;
  missing: (keys: string[]) => void;
}

/**
 * A page's comments. Those on the whole page go under its title (`top`); those on stretches of its words are opened from
 * their bubbles: `editor` goes to the page's editor, `layer` is what floats over the page (and, under the writing, the
 * comments whose words have since changed, so none is lost).
 */
export function useInlineComments(pageId: string, { me, canWrite, removesAll = false }: {
  me: CommentAuthor; canWrite: boolean; removesAll?: boolean;
}): { editor: EditorComments; top: React.ReactNode; layer: React.ReactNode } {
  const { comments, add, remove } = usePageComments(pageId);
  // A comment on no words is on the whole page.
  const threads = useMemo(() => threadsOf(comments.filter((c) => c.quote)), [comments]);
  const onPage = useMemo(() => comments.filter((c) => !c.quote), [comments]);
  const [shown, setShown] = useState<{ key: string; anchor: CommentAnchor; at: DOMRect } | null>(null);
  const [gone, setGone] = useState<string>('');
  const close = useCallback(() => setShown(null), []);
  // Told from inside the editor's own drawing, so the state changes a moment later.
  const missing = useCallback((keys: string[]) => queueMicrotask(() => setGone(keys.join('\u0002'))), []);
  const open = useCallback((key: string, at: DOMRect) => {
    const thread = threads.find((t) => t.key === key);
    if (thread) setShown((now) => (now?.key === key ? null : { key, anchor: thread, at }));
  }, [threads]);
  const compose = useCallback((anchor: CommentAnchor, at: DOMRect) => setShown({ key: threadKey(anchor), anchor, at }), []);

  const editor = useMemo<EditorComments>(
    () => ({ threads, active: shown?.key ?? null, canWrite, open, compose, missing }),
    [threads, shown?.key, canWrite, open, compose, missing],
  );
  const mine = (comment: PageComment) => comment.authorEmail === me.email.toLowerCase();
  const mayRemove = (comment: PageComment) => removesAll || mine(comment);
  // Their own picture is known here even on a comment written before pictures were kept.
  const pictureOf = (comment: PageComment) => comment.photoUrl ?? (mine(comment) ? me.photoUrl ?? null : null);
  const lost = threads.filter((t) => gone.split('\u0002').includes(t.key));

  const top = (
    <PageDiscussion
      pageId={pageId} comments={onPage} canWrite={canWrite} pictureOf={pictureOf} canRemove={mayRemove}
      onAdd={(text) => add(me, text, { quote: '', prefix: '' })} onRemove={(id) => void remove(id)}
    />
  );

  const layer = (
    <>
      {shown && (
        <CommentPopover
          at={shown.at} quote={shown.anchor.quote} comments={threads.find((t) => t.key === shown.key)?.comments ?? []}
          canWrite={canWrite} pictureOf={pictureOf} canRemove={mayRemove} onClose={close}
          onAdd={(text) => add(me, text, { quote: shown.anchor.quote, prefix: shown.anchor.prefix })}
          onRemove={(id) => void remove(id)}
        />
      )}
      {lost.length > 0 && (
        <section className="mt-12 pt-6 border-t border-ink/12 flex flex-col gap-3">
          <h2 className="font-sans-main text-[14px] font-semibold text-ink-mute">{tr('Comments on words that have changed')}</h2>
          {lost.map((thread) => (
            <Pressable
              key={thread.key} type="button" onClick={(e) => open(thread.key, e.currentTarget.getBoundingClientRect())}
              onMouseDown={(e) => e.stopPropagation()}
              className="text-start rounded-[8px] px-2 py-1.5 -mx-2 cursor-pointer transition-colors hover:bg-ink/6"
            >
              <span dir="auto" className="block font-sans-main text-[14px] text-ink-mute line-through truncate">{thread.quote}</span>
              <span dir="auto" className="block font-sans-main text-[16px] truncate">{thread.comments[0].text}</span>
            </Pressable>
          ))}
        </section>
      )}
    </>
  );

  return { editor, top, layer };
}
