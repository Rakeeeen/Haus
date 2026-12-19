import React from 'react';
import { AppModal } from '@/ui/AppModal';
import { tr } from '@/lib/i18n';

/** Asks before a page is deleted, saying when the pages inside it go too. */
export const DeletePageModal: React.FC<{ isOpen: boolean; hasInside: boolean; onClose: () => void; onConfirm: () => void }> = ({ isOpen, hasInside, onClose, onConfirm }) => (
  <AppModal
    isOpen={isOpen}
    onClose={onClose}
    title={tr('Delete page')}
    confirm={{ message: hasInside ? tr('Sure? Delete it and the pages inside') : tr('Sure? Delete'), confirmText: tr('Delete page'), onConfirm, variant: 'warning' }}
  />
);
