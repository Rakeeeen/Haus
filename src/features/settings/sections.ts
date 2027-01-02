import type React from 'react';
import { IconBell, IconMoon, IconPeople, IconPerson, IconSun, IconSystem, IconTrash2 } from '@/ui/icons';
import { tr } from '@/lib/i18n';

export type SectionId = 'account' | 'day' | 'look' | 'notifications' | 'guests' | 'app' | 'trash';

interface Section { id: SectionId; label: string; about: string; icon: React.FC<{ size?: number }>; ownerOnly?: boolean }

const SECTIONS: readonly Section[] = [
  { id: 'account', label: tr('Account and security'), about: tr('Who you are, and how Haus opens.'), icon: IconPerson },
  { id: 'day', label: tr('Your day'), about: tr('Prayer times, water and fasting.'), icon: IconMoon },
  { id: 'look', label: tr('Look and language'), about: tr('How Haus looks and what it speaks.'), icon: IconSun },
  { id: 'notifications', label: tr('Notifications'), about: tr('What Haus tells you on this device, and how.'), icon: IconBell },
  { id: 'guests', label: tr('Guests'), about: tr('Who else may come in.'), icon: IconPeople, ownerOnly: true },
  { id: 'app', label: tr('This app'), about: tr('Haus on this computer or phone, and its keys.'), icon: IconSystem },
  { id: 'trash', label: tr('Trash'), about: tr('What was deleted, to bring back.'), icon: IconTrash2, ownerOnly: true },
];

export const sectionsFor = (isOwner: boolean) => SECTIONS.filter((s) => isOwner || !s.ownerOnly);
