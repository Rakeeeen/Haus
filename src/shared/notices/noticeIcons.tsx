import type React from 'react';
import type { NoticeKind } from '@/domain/notices';
import { IconBanknote, IconChecklist, IconPlay, IconRotateCcw, IconWaterDrop } from '@/ui/icons';

/** The mark each kind of notification carries in the list and in the settings. */
export const NOTICE_ICON: Record<NoticeKind, React.FC<{ size?: number }>> = {
  focus: IconPlay, water: IconWaterDrop, tasks: IconChecklist, money: IconBanknote, subscriptions: IconRotateCcw,
};
