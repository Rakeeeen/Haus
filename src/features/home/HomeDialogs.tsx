import React from 'react';
import { signOutUser } from '@/data/auth';
import type { useGuests } from '@/data/useMembers';
import type { useSystemStatus } from '@/data/useSystemStatus';
import { AppModal } from '@/ui/AppModal';
import type { useAvatar } from '@/features/home/useAvatar';
import { GuestsModal } from '@/features/home/components/GuestsModal';
import { PauseModal } from '@/features/home/components/PauseModal';

/** Which of Home's dialogs is open. */
export type HomeDialog = 'guests' | 'pause' | 'logout' | 'fingerprint' | null;

/** Home's dialogs (the fingerprint has its own): a failed picture, pausing, the guests, and logging out over a running timer. */
export const HomeDialogs: React.FC<{
  open: HomeDialog;
  onClose: () => void;
  isOwner: boolean;
  avatar: ReturnType<typeof useAvatar>;
  system: ReturnType<typeof useSystemStatus>;
  guests: ReturnType<typeof useGuests>;
}> = ({ open, onClose, isOwner, avatar, system, guests }) => (
  <>
    <AppModal
      isOpen={avatar.failed}
      onClose={avatar.dismissFailure}
      title="Upload failed"
      confirm={{ message: 'Something went wrong while uploading your avatar. Please try again.', confirmText: 'Got it', cancelText: 'Dismiss', onConfirm: avatar.dismissFailure }}
    />
    {isOwner && (
      <>
        <PauseModal isOpen={open === 'pause'} onClose={onClose} onPause={(message) => system.setPaused(true, message)} />
        <GuestsModal isOpen={open === 'guests'} onClose={onClose} guests={guests.guests} statuses={guests.statuses} error={guests.error}
          onInvite={guests.invite} onSetActive={guests.setActive} onRemove={guests.remove} />
      </>
    )}
    <AppModal
      isOpen={open === 'logout'}
      onClose={onClose}
      title="Timer is running"
      confirm={{ message: 'You have an active Pomodoro session. Logging out will stop your timer and unsaved progress will be lost.', confirmText: 'Log out', cancelText: 'Stay', onConfirm: () => { onClose(); void signOutUser(); } }}
    />
  </>
);
