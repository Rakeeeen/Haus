import type { MenuItem } from '@/ui/ContextMenu';
import { IconClose, IconCloseSquare, IconPin, IconPinOff } from '@/ui/icons';
import { tr } from '@/lib/i18n';

/** What a right click on a tab offers. `only`: it is the one tab left, which stays. */
export const tabMenu = ({ pinned, only, pin, close, closeOthers }: { pinned: boolean; only: boolean; pin: () => void; close: () => void; closeOthers: () => void }): MenuItem[] => [
  { kind: 'item', label: pinned ? tr('Unpin tab') : tr('Pin tab'), icon: pinned ? IconPinOff : IconPin, onSelect: pin },
  { kind: 'separator' },
  { kind: 'item', label: tr('Close tab'), icon: IconClose, hint: '⌘W', disabled: only, onSelect: close },
  { kind: 'item', label: tr('Close other tabs'), icon: IconCloseSquare, disabled: only, onSelect: closeOthers },
];
