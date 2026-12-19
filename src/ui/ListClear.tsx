import React from 'react';
import { LIST_CHOICE, LIST_RULE } from '@/ui/menuStyle';
import { tr } from '@/lib/i18n';

/** The end of a list that keeps several choices: a straight rule, then the line that lets them all go. */
export const ListClear: React.FC<{ onClear: () => void }> = ({ onClear }) => (
  <>
    <li role="separator" className={LIST_RULE} />
    <li role="none">
      <button type="button" onClick={onClear} className={`${LIST_CHOICE} text-ink-mute`}>
        <span aria-hidden className="w-4 shrink-0 text-center">×</span>
        {tr('Clear')}
      </button>
    </li>
  </>
);
