import React from 'react';
import { sharpPhoto } from '@/domain/googlePhoto';
import { Avatar } from '@/ui/Avatar';
import { tr } from '@/lib/i18n';

/** Your picture, as the way into the settings. */
export const ProfileButton: React.FC<{ name: string; photoUrl: string | null; size: number; onClick: () => void }> = ({ name, photoUrl, size, onClick }) => (
  <button type="button" onClick={onClick} aria-label={tr('Settings')} data-tip={tr('Settings')} // audit-disable-line raw-element — a picture that is pressed, not a button's look
    className="push shrink-0 rounded-full cursor-pointer" style={{ width: size, height: size }}>
    {/* The round shape is a layer inside: it gives way with a row's push as a button's does. */}
    <span className="push-face flex items-center justify-center overflow-hidden rounded-full ring-1 ring-ink/20">
      <Avatar name={name} photoUrl={photoUrl && sharpPhoto(photoUrl)} size={size} className="!w-full !h-full" />
    </span>
  </button>
);
