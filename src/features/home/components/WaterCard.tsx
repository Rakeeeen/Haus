import { BigCardHeader } from '@/features/home/components/BigCardTitle';
import { RippleIcon } from '@/shared/water/RippleIcon';
import { WaterPool } from '@/shared/water/WaterPool';
import React from 'react';
import { Button } from '@/ui/Button';
import { IconPlus as Plus } from '@/ui/icons';
import { PixelCount } from '@/ui/PixelCount';
import { WATER_GOAL } from '@/domain/water';
import { useMediaQuery } from '@/ui/useElementHeight';
import { tr } from '@/lib/i18n';

/**
 * The big card's body for Water: today's glass count and the Add Glass action. After Maghrib the count gives way to the
 * day's pool gone to night: its rings say how the day went, and the moon on the water says it is over.
 */
export const WaterCardBody: React.FC<{
  glasses: number;
  fillLevel: number;
  locked: boolean;
  onAddGlass: (e: React.MouseEvent) => void;
}> = ({ glasses, fillLevel, locked, onAddGlass }) => {
  const phone = useMediaQuery('(max-width: 639px)');
  return (
  <div className="flex-1 flex flex-col justify-between">
    <BigCardHeader title={tr('WATER')} icon={<RippleIcon size={36} fillLevel={fillLevel} />} />

    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-8 mt-6 max-sm:flex-1 max-sm:justify-start">
      {/* A phone's card is tall: the count stands alone in the middle of it, and says enough without a caption. */}
      <div className="flex max-sm:flex-1 max-sm:items-center max-sm:justify-center">
        {locked ? (
          <WaterPool glasses={glasses} goal={WATER_GOAL} night label={tr('Water closed until Fajr')} style={{ width: phone ? 'min(56vw, 220px)' : 'clamp(120px, 13vw, 168px)' }} />
        ) : (
          <PixelCount value={glasses} of={WATER_GOAL} height={phone ? 'min(23vw, 96px)' : 'clamp(60px, 6vw, 84px)'} />
        )}
      </div>

      {locked ? (
        <span className="font-sans-main text-sm font-bold text-ink-mute max-sm:text-center">{tr('Reopens at Fajr')}</span>
      ) : (
        <Button onClick={onAddGlass} className="max-sm:w-full max-sm:justify-center">
          <Plus size={18} />
          {tr('Add Glass')}
        </Button>
      )}
    </div>
  </div>
);
};
