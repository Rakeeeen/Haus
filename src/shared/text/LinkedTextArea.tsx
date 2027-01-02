import React, { useRef, useState } from 'react';
import { hasLink } from '@/domain/linkParts';
import { FIELD_BOX } from '@/ui/fieldStyle';
import { TextArea } from '@/ui/Form';
import { Linked } from '@/shared/text/Linked';

/**
 * A text box whose links can be opened. A box can't hold a link, so while it isn't being written in and has one, its text
 * is shown in the same box as text; pressing it anywhere but on a link goes back to writing, at the end. Without a link it
 * is the plain box, always.
 */
export const LinkedTextArea: React.FC<React.ComponentProps<typeof TextArea> & { value: string }> = ({
  value, disabled, onFocus, onBlur, ...props
}) => {
  const [writing, setWriting] = useState(false);
  /** Set by the press that left the shown text, so the caret goes to the end rather than the start. */
  const fromShown = useRef(false);
  const write = () => { if (disabled) return; fromShown.current = true; setWriting(true); };

  if (writing || !hasLink(value)) {
    return (
      <TextArea {...props} value={value} disabled={disabled} autoFocus={writing}
        onFocus={(e) => {
          if (fromShown.current) e.target.setSelectionRange(value.length, value.length);
          fromShown.current = false;
          setWriting(true);
          onFocus?.(e);
        }}
        onBlur={(e) => { setWriting(false); onBlur?.(e); }} />
    );
  }
  return (
    // As tall as the box it stands for, so nothing under it moves when it turns into one.
    // audit-disable-next-line raw-element
    <div role="textbox" aria-multiline aria-readonly={disabled} aria-label={props['aria-label'] ?? props.placeholder} tabIndex={disabled ? -1 : 0} dir="auto"
      onClick={write} onKeyDown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) { e.preventDefault(); write(); } }}
      className={`${FIELD_BOX} font-sans-main rounded-[22px] px-5 py-3 text-[16px] leading-relaxed h-[120px] overflow-y-auto whitespace-pre-wrap break-words ${disabled ? 'opacity-60' : 'cursor-text'}`}>
      <Linked text={value} />
    </div>
  );
};
