// audit-disable-file index-key — a stretch's place in the text is what it is
import React from 'react';
import { linkParts } from '@/domain/linkParts';

/** A press on a link is the link's alone: the row or card it stands in doesn't open, and no drag starts from it. */
const own = (e: React.SyntheticEvent) => e.stopPropagation();

/**
 * Written text as it was written, with every address in it coloured and opening in a new tab (the Mac app hands it to the
 * browser). Its letters and digits are drawn as typed (global.css, `.written-link`). Not for inside a button, which can hold no link.
 */
export const Linked: React.FC<{ text: string }> = ({ text }) => (
  <>
    {linkParts(text).map((part, i) => (part.href ? (
      <a key={i} href={part.href} target="_blank" rel="noopener noreferrer" dir="ltr" draggable={false}
        onClick={own} onPointerDown={own} onDoubleClick={own}
        className="written-link text-[var(--sepia-mark)] underline underline-offset-[3px] break-all cursor-pointer">{part.text}</a>
    ) : part.text))}
  </>
);
