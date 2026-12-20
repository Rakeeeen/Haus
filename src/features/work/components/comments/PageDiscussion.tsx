import React, { useState } from 'react';
import type { PageComment } from '@/domain/work/pageShare';
import { CommentComposer } from '@/features/work/components/comments/CommentComposer';
import { CommentItem } from '@/features/work/components/comments/CommentItem';
import { useStoredState } from '@/lib/useStoredState';
import { AutoHeight } from '@/ui/AutoHeight';
import { QuietButton } from '@/ui/QuietButton';
import { IconChevronDown, IconComment } from '@/ui/icons';
import { tr } from '@/lib/i18n';

const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';

/**
 * The talk about the whole page, under its title, as Notion's: a quiet "Add a comment" until there is one; then a line that
 * folds the comments away (remembered on this device) over them. A line closes it off from the writing.
 */
export const PageDiscussion: React.FC<{
  pageId: string;
  comments: readonly PageComment[];
  canWrite: boolean;
  pictureOf: (comment: PageComment) => string | null;
  canRemove: (comment: PageComment) => boolean;
  onAdd: (text: string) => Promise<void>;
  onRemove: (id: string) => void;
}> = ({ pageId, comments, canWrite, pictureOf, canRemove, onAdd, onRemove }) => {
  const [writing, setWriting] = useState(false);
  const [open, setOpen] = useStoredState(`haus:page-comments:${pageId}`, true, isBoolean);
  const add = (
    <QuietButton onClick={() => setWriting(true)}>
      <IconComment size={16} />{tr('Add a comment')}
    </QuietButton>
  );
  const composer = <CommentComposer autoFocus onSend={onAdd} onDismiss={() => setWriting(false)} />;

  const any = comments.length > 0;
  if (!any && !canWrite) return null;
  // One tree with or without comments, so the box doesn't move when the first one arrives; the height eases between states.
  return (
    <div className={any ? '-mt-4 mb-8 pb-5 border-b border-ink/10' : '-mt-4 mb-6'}>
      <AutoHeight>
        <section aria-label={tr('Comments')} className="flex flex-col gap-5">
          {any && (
            <QuietButton aria-expanded={open} onClick={() => setOpen(!open)}>
              <IconChevronDown size={14} className={`transition-transform duration-200 ${open ? '' : 'ltr:-rotate-90 rtl:rotate-90'}`} />
              {tr('Comments')}
              <span className="tabular-nums">{comments.length}</span>
            </QuietButton>
          )}
          {open && comments.map((c) => <CommentItem key={c.id} comment={c} picture={pictureOf(c)} onRemove={canRemove(c) ? () => onRemove(c.id) : undefined} />)}
          {canWrite && (open || !any) && (writing ? composer : add)}
        </section>
      </AutoHeight>
    </div>
  );
};
