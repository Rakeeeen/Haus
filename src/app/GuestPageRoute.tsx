import React from 'react';
import { GuestPage } from '@/features/guests/GuestPage';
import { useTaskEditor } from '@/features/work/components/useTaskEditor';

/** A guest's page with the task window over it: the one every work screen opens, put together here (a feature never imports another). */
export const GuestPageRoute: React.FC<{ navigate: (to: string) => void; author: string; authorPhoto: string | null }> = ({ navigate, author, authorPhoto }) => {
  const editor = useTaskEditor(author, authorPhoto);
  return (
    <>
      <GuestPage navigate={navigate} onOpenTask={(task) => editor.open({ kind: 'edit', task })} />
      {editor.modal}
    </>
  );
};
