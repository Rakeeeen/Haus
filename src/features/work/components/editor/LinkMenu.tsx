import React, { useState } from 'react';
import type { Editor } from '@tiptap/core';
import { webLink } from '@/domain/work/webLink';
import { Button } from '@/ui/Button';
import { TextInput } from '@/ui/Form';
import { tr } from '@/lib/i18n';

/** Gives the picked words a link (or changes it, or takes it off), in the selection menu. Enter applies. */
export const LinkMenu: React.FC<{ editor: Editor; onDone: () => void }> = ({ editor, onDone }) => {
  const current = (editor.getAttributes('link').href as string | undefined) ?? '';
  const [typed, setTyped] = useState(current);
  const [refused, setRefused] = useState(false);
  const words = () => editor.chain().focus().extendMarkRange('link');

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    const href = webLink(typed);
    if (!href) return setRefused(true);
    words().setLink({ href }).run();
    onDone();
  };

  return (
    <form onSubmit={apply} className="flex flex-col gap-2 p-1 w-72">
      <TextInput
        autoFocus className="note-link-input" value={typed} dir={typed ? 'ltr' : undefined} aria-label={tr('Link')} aria-invalid={refused}
        placeholder={tr('Paste or type a link')} onChange={(e) => { setTyped(e.target.value); setRefused(false); }}
      />
      {refused && <p role="status" className="font-sans-main text-[14px] text-rust">{tr('That isn’t a link.')}</p>}
      <div className="flex justify-end gap-2">
        {current && <Button tone="ghost" size="sm" onClick={() => { words().unsetLink().run(); onDone(); }}>{tr('Remove link')}</Button>}
        <Button size="sm" type="submit">{tr('Apply')}</Button>
      </div>
    </form>
  );
};
