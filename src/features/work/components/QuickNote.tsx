import React, { useState } from 'react';
import { BareTextArea } from '@/ui/BareTextArea';
import { Button } from '@/ui/Button';
import { FIELD_BOX } from '@/ui/fieldStyle';
import { tr } from '@/lib/i18n';

/** A note in one go: write, Enter, done — without leaving the list. Shift+Enter starts a new line. */
export const QuickNote: React.FC<{ onSave: (text: string) => void }> = ({ onSave }) => {
  const [text, setText] = useState('');
  const save = () => {
    if (!text.trim()) return;
    onSave(text.trim());
    setText('');
  };
  return (
    <div className="flex items-end gap-3">
      <BareTextArea
        dir="auto" value={text} aria-label={tr('A quick note')} placeholder={tr('A quick note')}
        rows={Math.min(8, text.split('\n').length)}
        className={`${FIELD_BOX} rounded-box px-5 py-3 font-sans-main text-[16px] leading-relaxed`}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); save(); } }}
      />
      <Button disabled={!text.trim()} onClick={save}>{tr('Save')}</Button>
    </div>
  );
};
