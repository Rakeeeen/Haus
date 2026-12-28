import React from 'react';
import { IconButton } from '@/ui/Button';
import { IconChevronRight } from '@/ui/icons';
import { tr } from '@/lib/i18n';

/**
 * The day before and the day after, one press each: a pair at the start of the panel's head, where they stay whatever the
 * day turned to holds. The way back is first.
 */
export const DayArrows: React.FC<{ canOn: boolean; onBack: () => void; onOn: () => void }> = ({ canOn, onBack, onOn }) => (
  <div className="flex items-center gap-2 shrink-0">
    <IconButton aria-label={tr('Previous day')} data-tip={tr('Previous day')} onClick={onBack}>
      <IconChevronRight size={14} className="ltr:rotate-180" />
    </IconButton>
    <IconButton aria-label={tr('Next day')} data-tip={tr('Next day')} disabled={!canOn} onClick={onOn}>
      <IconChevronRight size={14} className="rtl:rotate-180" />
    </IconButton>
  </div>
);
