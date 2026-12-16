import React, { useState } from 'react';
import type { Sprint } from '@/domain/work/types';
import { AppModal } from '@/ui/AppModal';
import { IconButton } from '@/ui/Button';
import { IconTrash2 as Trash2 } from '@/ui/icons';
import { tr } from '@/lib/i18n';

/** A bin that asks "sure?" in a dialog before deleting a sprint. Its tasks stay, out of any sprint. */
export const SprintDeleteButton: React.FC<{ sprint: Sprint; onDelete: (sprint: Sprint) => Promise<void> }> = ({ sprint, onDelete }) => {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <IconButton tone="ghost" size="sm" aria-label={tr('Delete sprint')} data-tip={tr('Delete sprint')} className="hover:!text-rust" onClick={() => setAsking(true)}>
        <Trash2 size={14} />
      </IconButton>
      <AppModal
        isOpen={asking}
        onClose={() => setAsking(false)}
        maxWidth="max-w-sm"
        confirm={{ message: tr('Delete this sprint? Its tasks stay, without a sprint.'), confirmText: tr('Delete'), onConfirm: () => void onDelete(sprint) }}
      />
    </>
  );
};
