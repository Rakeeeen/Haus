import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { declineBanners, setBanners, shouldAskForBanners } from '@/lib/systemNotify';
import { tr } from '@/lib/i18n';
import { IconBell } from '@/ui/icons';
import { SwingIn, Toast } from '@/ui/Toast';

/**
 * On a browser's first visit: whether the computer may show Haus's notices as its own banners. Asked by Haus's card first,
 * so the browser's question comes only after a yes; either answer is kept, and the switch in Settings changes it.
 */
export const BannerAsk: React.FC = () => {
  const [asking, setAsking] = useState(shouldAskForBanners);
  const answer = (yes: boolean) => {
    setAsking(false);
    if (yes) void setBanners(true);
    else declineBanners();
  };
  return (
    <AnimatePresence>
      {asking && (
        <Toast key="banners" caption={tr('Notifications')} text={tr('Show them on this computer too?')}
          action={{ label: tr('Yes'), onClick: () => answer(true) }} dismiss={{ label: tr('No'), onClick: () => answer(false) }}
          icon={<SwingIn from={-30}><IconBell size={22} /></SwingIn>} />
      )}
    </AnimatePresence>
  );
};
