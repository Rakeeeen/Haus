import React, { useState } from 'react';
import { useComments } from '@/data/useWork';
import { shortDate } from '@/features/work/components/chips';
import { Button } from '@/ui/Button';
import { TextInput } from '@/ui/Form';
import { tr } from '@/lib/i18n';
import { Pressable } from '@/ui/Pressable';

/** A saved task's comments, and the line to add one. `run` is the editor's: it holds its busy state and shows what failed. */
export const TaskComments: React.FC<{
  taskId: string;
  /** The task's title as it reads now, kept with the comment. */
  title: string;
  author: string;
  guestUid?: string;
  busy: boolean;
  run: (job: () => Promise<void>) => void;
}> = ({ taskId, title, author, guestUid, busy, run }) => {
  const { comments, add, remove } = useComments(taskId);
  const [comment, setComment] = useState('');
  const send = () => run(async () => { await add(author, comment, guestUid, title); setComment(''); });

  return (
    <div>
      <p className="font-sans-main uppercase tracking-widest mb-3 text-[12px] font-semibold text-ink-mute">{tr('Comments')}</p>
      <div className="flex flex-col gap-3 mb-3">
        {comments.length === 0 && <p className="font-mono-main text-[12px] text-ink-mute">{tr('No comments yet.')}</p>}
        {comments.map((c) => (
          <div key={c.id} className="rounded-box bg-ink/5 px-4 py-3">
            <div className="flex items-center justify-between gap-3 mb-1">
              <span className="font-mono-main text-[12px] uppercase tracking-widest text-ink-mute">{c.author} · {shortDate(c.at.slice(0, 10))}</span>
              <Pressable onClick={() => remove(c.id)} className="font-mono-main text-[12px] uppercase tracking-widest text-ink-mute hover:text-rust transition-colors">{tr('Delete')}</Pressable>
            </div>
            <p dir="auto" className="font-mono-main text-[14px] leading-relaxed whitespace-pre-wrap">{c.text}</p>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <TextInput font="sans" dir="auto" value={comment} onChange={(e) => setComment(e.target.value)} placeholder={tr('Add a comment…')}
          onKeyDown={(e) => { if (e.key === 'Enter' && comment.trim()) send(); }} />
        <Button tone="outline" disabled={busy || !comment.trim()} onClick={send}>{tr('Post')}</Button>
      </div>
    </div>
  );
};
