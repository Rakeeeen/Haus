import React from 'react';
import type { Editor } from '@tiptap/core';
import { kindOf, turnInto, turnTarget } from '@/features/work/components/editor/turnInto';
import { TURN_KINDS } from '@/features/work/components/editor/turnKinds';
import { MenuRow } from '@/ui/MenuRow';
import { tr } from '@/lib/i18n';

/** "Turn into", under the marks of the selection menu: what the picked words' block can become. */
export const TurnMenu: React.FC<{ editor: Editor; onDone: () => void }> = ({ editor, onDone }) => {
  const pos = turnTarget(editor.state);
  const node = pos === null ? null : editor.state.doc.nodeAt(pos);
  const now = node ? kindOf(node) : null;
  return (
    <div role="group" aria-label={tr('Turn into')} className="flex flex-col gap-0.5 w-52 max-h-64 overflow-y-auto">
      {TURN_KINDS.map(({ value, label, Icon }) => (
        <MenuRow key={value} active={now === value} onMouseDown={(e) => e.preventDefault()} onClick={() => { if (pos !== null) turnInto(editor, pos, value); onDone(); }}>
          <Icon size={16} />{label}
        </MenuRow>
      ))}
    </div>
  );
};
