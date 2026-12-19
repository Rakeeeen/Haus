import React from 'react';
import { Button } from '@/ui/Button';
import { Spinner } from '@/ui/Spinner';
import { IconLogin } from '@/ui/icons';
import { tr } from '@/lib/i18n';

/** "Continue with Google", spinning while it works; `waiting` says something instead (the Mac app, waiting on the browser). */
export const GoogleButton: React.FC<{ onClick: () => void; busy: boolean; disabled: boolean; waiting?: string }> = ({ onClick, busy, disabled, waiting }) => (
  <Button onClick={onClick} disabled={disabled} className="w-full">
    {busy && waiting ? <span>{waiting}</span> : busy ? <Spinner /> : (
      <>
        <IconLogin size={20} className="rtl:-scale-x-100" />
        <span>{tr('CONTINUE WITH GOOGLE')}</span>
      </>
    )}
  </Button>
);
