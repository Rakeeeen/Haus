import React from 'react';
import type { PageComment } from '@/domain/work/pageShare';
import { shortDate } from '@/features/work/components/chips';
import { Avatar } from '@/ui/Avatar';
import { IconButton } from '@/ui/Button';
import { IconTrash2 } from '@/ui/icons';
import { tr } from '@/lib/i18n';
import { Linked } from '@/shared/text/Linked';

/** One comment as it reads: who (their letter, name and when), then what they said, in line under the name. */
export const CommentItem: React.FC<{ comment: PageComment; picture?: string | null; onRemove?: () => void }> = ({ comment, picture, onRemove }) => (
  <article className="group flex gap-3">
    <Avatar name={comment.author} photoUrl={picture} size={28} />
    <div className="flex-1 min-w-0">
      <header className="flex items-center gap-2 h-7">
        <span className="min-w-0 truncate font-sans-main text-[14px] font-bold text-ink">{comment.author}</span>
        <span className="shrink-0 font-sans-main text-[12px] text-ink-mute">{shortDate(comment.at.slice(0, 10))}</span>
        {onRemove && (
          <span className="show-on-hover ms-auto">
            <IconButton tone="ghost" size="sm" aria-label={tr('Delete')} data-tip={tr('Delete')} onClick={onRemove}><IconTrash2 size={14} /></IconButton>
          </span>
        )}
      </header>
      <p dir="auto" className="mt-1 font-sans-main text-[15px] leading-7 text-ink whitespace-pre-wrap break-words"><Linked text={comment.text} /></p>
    </div>
  </article>
);
