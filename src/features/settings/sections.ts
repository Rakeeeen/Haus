import type React from 'react';
import { IconBell, IconKeyboard, IconLock, IconPeople, IconPerson, IconSun, IconSystem, IconTrash2 } from '@/ui/icons';
import { tr } from '@/lib/i18n';

export type SectionId = 'account' | 'security' | 'look' | 'notifications' | 'guests' | 'app' | 'shortcuts' | 'trash';

interface Section { id: SectionId; label: string; about: string; icon: React.FC<{ size?: number }>; ownerOnly?: boolean }

const SECTIONS: readonly Section[] = [
  { id: 'account', label: tr('Account'), about: tr('Who you are in Haus.'), icon: IconPerson },
  { id: 'security', label: tr('Security'), about: tr('Who can open Haus and your money.'), icon: IconLock },
  { id: 'look', label: tr('Look and language'), about: tr('How Haus looks and what it speaks.'), icon: IconSun },
  { id: 'notifications', label: tr('Notifications'), about: tr('What Haus tells you on this device, and how.'), icon: IconBell },
  { id: 'guests', label: tr('Guests'), about: tr('Who else may come in.'), icon: IconPeople, ownerOnly: true },
  { id: 'app', label: tr('This app'), about: tr('Haus on this computer or phone.'), icon: IconSystem },
  { id: 'shortcuts', label: tr('Shortcuts'), about: tr('The keys that save a trip.'), icon: IconKeyboard },
  { id: 'trash', label: tr('Trash'), about: tr('What was deleted, to bring back.'), icon: IconTrash2, ownerOnly: true },
];

export const sectionsFor = (isOwner: boolean) => SECTIONS.filter((s) => isOwner || !s.ownerOnly);
