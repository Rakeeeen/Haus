import React, { useEffect, useState } from 'react';
import type { Sprint } from '@/domain/work/types';
import { Button } from '@/ui/Button';
import { tr } from '@/lib/i18n';

/** How long the "Sure?" stays up before the button goes back to being a plain one. */
const SURE_MS = 4000;

/** Delete a sprint: the first press asks, the second does it. Its tasks stay, out of any sprint. */
export const SprintDeleteButton: React.FC<{ sprint: Sprint; onDelete: (sprint: Sprint) => Promise<void> }> = ({ sprint, onDelete }) => {
  const [sure, setSure] = useState(false);
  useEffect(() => {
    if (!sure) return;
    const back = window.setTimeout(() => setSure(false), SURE_MS);
    return () => window.clearTimeout(back);
  }, [sure]);
  return (
    <Button tone={sure ? 'danger' : 'ghost'} size="sm" onClick={() => (sure ? void onDelete(sprint) : setSure(true))}>
      {sure ? tr('Sure? Delete sprint') : tr('Delete sprint')}
    </Button>
  );
};
