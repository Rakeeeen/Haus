import { BigCardTitle } from '@/features/home/components/BigCardTitle';
import { PlantVector } from '@/shared/water/PlantVector';
import React from 'react';
import { Button } from '@/ui/Button';
import { IconPlus as Plus } from '@/ui/icons';
import { PixelCount } from '@/ui/PixelCount';
import { WATER_GOAL } from '@/domain/waterPlant';
import { useMediaQuery } from '@/ui/useElementHeight';
import { tr } from '@/lib/i18n';

/** The big card's body for Water: today's glass count and the Add Glass action. */
export const WaterCardBody: React.FC<{
  glasses: number;
  fillLevel: number;
  locked: boolean;
  onAddGlass: (e: React.MouseEvent) => void;
}> = ({ glasses, fillLevel, locked, onAddGlass }) => {
  const phone = useMediaQuery('(max-width: 639px)');
  return (
  <div className="flex-1 flex flex-col justify-between">
    <div className="flex justify-between items-start">
      <div>
        <BigCardTitle>{tr('WATER')}</BigCardTitle>
      </div>
      <div className="text-ink">
        <PlantVector size={36} fillLevel={fillLevel} />
      </div>
    </div>

    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-8 mt-6 max-sm:flex-1 max-sm:justify-start">
      {/* A phone's card is tall: the count stands alone in the middle of it, and says enough without a caption. */}
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3 max-sm:flex-1 max-sm:items-center max-sm:justify-center">
        <PixelCount value={glasses} of={WATER_GOAL} height={phone ? 'min(23vw, 96px)' : 'clamp(60px, 6vw, 84px)'} />
        <span className="font-sans-main text-sm font-bold uppercase tracking-wider text-ink-mute sm:ms-2 leading-none max-sm:hidden">{tr('glasses today')}</span>
      </div>

      <Button onClick={onAddGlass} disabled={locked} className="max-sm:w-full max-sm:justify-center">
        <Plus size={18} />
        {locked ? tr('Reopens at Fajr') : tr('Add Glass')}
      </Button>
    </div>
  </div>
);
};
