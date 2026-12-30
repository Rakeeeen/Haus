import React from 'react';
import type { Editor } from '@tiptap/core';
import { colorRgb, markerStroke, NOTE_COLORS } from '@/features/work/components/editor/colors';
import { tr } from '@/lib/i18n';
import { Pressable } from '@/ui/Pressable';

/** The colours for the picked words: as a highlighter stroke, or as their ink. The first swatch takes the colour off. */
export const ColorMenu: React.FC<{ editor: Editor; mark: 'highlight' | 'textColor'; onDone: () => void }> = ({ editor, mark, onDone }) => {
  const pick = (color: string | null) => {
    const chain = editor.chain().focus();
    if (color) chain.setMark(mark, { color }).run();
    else chain.unsetMark(mark).run();
    onDone();
  };
  const swatch = 'grid place-items-center w-8 h-8 rounded-[8px] transition-colors hover:bg-ink/8 cursor-pointer';
  return (
    <div role="group" aria-label={mark === 'highlight' ? tr('Highlight') : tr('Text color')} className="grid grid-cols-5 gap-0.5 justify-items-center">
      <Pressable type="button" className={swatch} aria-label={tr('No color')} data-tip={tr('No color')} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(null)}>
        <span className="block w-4 h-4 rounded-full border border-ink/30 bg-[linear-gradient(135deg,transparent_45%,currentColor_45%,currentColor_55%,transparent_55%)] text-ink-mute" />
      </Pressable>
      {NOTE_COLORS.map((color) => (
        <Pressable key={color.value} type="button" className={swatch} aria-label={color.label} data-tip={color.label} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(color.value)}>
          {mark === 'highlight'
            ? <span className="block w-6 h-4 bg-no-repeat bg-[length:100%_100%]" style={{ backgroundImage: markerStroke(color.value) }} />
            : <span className="block w-4 h-4 rounded-full" style={{ background: `rgb(${colorRgb(color.value)})` }} />}
        </Pressable>
      ))}
    </div>
  );
};
