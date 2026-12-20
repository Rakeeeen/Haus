import React, { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { Editor } from '@tiptap/core';
import { BlockHandle } from '@/features/work/components/blocks/BlockHandle';
import type { Overlay } from '@/features/work/components/blocks/blockSession';
import { useBlockGestures } from '@/features/work/components/blocks/useBlockGestures';

/** The page's words with what handles its blocks whole: the grip beside each, and the rectangle that picks several. */
export const BlockCanvas: React.FC<{ editor: Editor; children: React.ReactNode }> = ({ editor, children }) => {
  const marquee = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const overlay = useRef<Overlay | null>(null);
  useLayoutEffect(() => {
    overlay.current = { marquee: marquee.current!, line: line.current!, ghost: ghost.current! };
  }, []);
  useBlockGestures(editor, overlay);

  return (
    <>
      <BlockHandle editor={editor}>{children}</BlockHandle>
      {/* Outside the page: a screen sliding in would otherwise carry these with it. */}
      {createPortal(
        <>
          <div ref={marquee} className="block-marquee" hidden />
          <div ref={line} className="block-drop-line" hidden />
          <div ref={ghost} className="block-ghost" hidden />
        </>,
        document.body,
      )}
    </>
  );
};
