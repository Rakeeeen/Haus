import React from 'react';
import { Button } from '@/ui/Button';
import { tr } from '@/lib/i18n';

/** A dialog's head: its title, and its way out where it has one. */
export const ModalHeader: React.FC<{ titleId: string; title?: React.ReactNode; onClose?: () => void; phone: boolean }> = ({ titleId, title, onClose, phone }) => (
  <div
    className="flex items-center justify-between gap-3 px-5 pt-2 pb-4 sm:px-8 sm:pt-8 sm:pb-7"
    style={{ borderBottom: '1px solid color-mix(in srgb, var(--ink) 8%, transparent)' }}
  >
    {title && (
      <span id={titleId} className="font-sans-main font-black uppercase tracking-wide" style={{ fontSize: 13, color: 'var(--ink)' }}>
        {title}
      </span>
    )}
    {onClose && (
      <Button tone="outline" size="sm" onClick={onClose} className="ms-auto">
        {phone ? tr('Close') : 'ESC'}
      </Button>
    )}
  </div>
);
