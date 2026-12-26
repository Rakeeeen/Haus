import React from 'react';
import { tr } from '@/lib/i18n';
import { Button } from '@/ui/Button';
import { IconPlus as Plus } from '@/ui/icons';

/**
 * "New task" under a list of tasks. With nothing in the list it is all there is, so it takes the list's place: a wide dashed
 * slot, the outline Home gives a card that is waiting, and no sentence saying that nothing is there.
 */
export const NewTaskButton: React.FC<{ empty: boolean; onClick: () => void }> = ({ empty, onClick }) => (
  <Button
    tone="ghost"
    size="sm"
    onClick={onClick}
    className={empty ? 'w-full justify-center !h-24 !rounded-2xl !border !border-dashed !border-ink/20 hover:!border-ink/40' : 'justify-start !px-2 mt-2'}
  >
    <Plus size={14} /> {tr('New task')}
  </Button>
);
