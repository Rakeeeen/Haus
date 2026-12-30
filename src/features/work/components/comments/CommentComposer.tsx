import React, { useRef, useState } from 'react';
import { IconButton } from '@/ui/Button';
import { IconArrowUp } from '@/ui/icons';
import { useDismiss } from '@/ui/useDismiss';
import { tr } from '@/lib/i18n';
import { BareTextArea } from '@/ui/BareTextArea';

/**
 * Where a comment is written: one rounded box that grows with the words, its send button inside, the same room on every side
 * of it. Enter sends, Shift+Enter starts a new line. If it can't be sent the words stay in the box and it says so.
 */
export const CommentComposer: React.FC<{
  onSend: (text: string) => Promise<void>;
  autoFocus?: boolean;
  /** Pressed elsewhere (or Escape) with nothing written: the box may close. */
  onDismiss?: () => void;
}> = ({ onSend, autoFocus = false, onDismiss }) => {
  const [text, setText] = useState('');
  const [problem, setProblem] = useState('');
  const box = useRef<HTMLDivElement>(null);
  useDismiss(!!onDismiss && !text.trim(), () => onDismiss?.(), [box]);
  const send = async () => {
    if (!text.trim()) return;
    const written = text;
    setText('');
    setProblem('');
    try { await onSend(written); } catch { setText(written); setProblem(tr("Couldn't post the comment.")); }
  };

  return (
    <div ref={box} className="flex flex-col gap-2">
      <form
        onSubmit={(e) => { e.preventDefault(); void send(); }}
        className="flex items-end gap-3 p-2 ps-5 rounded-[23px] bg-ink/5 border border-ink/12 transition-colors focus-within:border-ink/45"
      >
        <BareTextArea
          rows={1} dir="auto" autoFocus={autoFocus} value={text} aria-label={tr('Add a comment…')} placeholder={tr('Add a comment…')}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }}
          // audit-disable-line class-soup — a one-off: used here only
          className="block flex-1 min-w-0 min-h-7 max-h-32 py-0.5 px-0 overflow-y-auto [field-sizing:content] font-sans-main text-[15px] leading-6 text-ink placeholder:text-ink-faint"
        />
        <IconButton type="submit" tone="primary" size="sm" disabled={!text.trim()} aria-label={tr('Post')} data-tip={tr('Post')}><IconArrowUp size={16} /></IconButton>
      </form>
      {problem && <p role="alert" className="px-5 font-sans-main text-[13px] text-rust">{problem}</p>}
    </div>
  );
};
