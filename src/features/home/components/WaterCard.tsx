import { BOWL_ICON } from '@/ui/sketchIcons.data';
import { BigCardHeader } from '@/features/home/components/BigCardTitle';
import { BowlIcon } from '@/shared/water/BowlIcon';
import { WaterBowl } from '@/shared/water/WaterBowl';
import React from 'react';
import { Button } from '@/ui/Button';
import { IconPlus as Plus } from '@/ui/icons';
import { PixelCount } from '@/ui/PixelCount';
import { useMediaQuery } from '@/ui/useElementHeight';
import { tr } from '@/lib/i18n';

/**
 * The big card's body for Water: today's glass count and the Add Glass action. While water is shut the count gives way to
 * the day's bowl (how full it is says how the day went) and the button to what shut it.
 */
export const WaterCardBody: React.FC<{
  glasses: number;
  goal: number;
  fillLevel: number;
  /** What a shut water day says; null while it is open. */
  closedText: string | null;
  /** The day's glasses are all drunk: there is nothing to add. */
  full: boolean;
  onAddGlass: (e: React.MouseEvent) => void;
}> = ({ glasses, goal, fillLevel, closedText, full, onAddGlass }) => {
  const phone = useMediaQuery('(max-width: 639px)');
  return (
  <div className="flex-1 flex flex-col justify-between">
    <BigCardHeader title={tr('WATER')} drawing={BOWL_ICON} icon={(size) => <BowlIcon size={size} fillLevel={fillLevel} />} />

    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-8 mt-6 max-sm:flex-1 max-sm:justify-start">
      {/* A phone's card is tall: the count stands alone in the middle of it, and says enough without a caption. */}
      <div className="flex max-sm:flex-1 max-sm:items-center max-sm:justify-center">
        {closedText ? (
          <WaterBowl glasses={glasses} goal={goal} label={closedText} style={{ width: phone ? 'min(68vw, 280px)' : 'clamp(200px, 22vw, 300px)' }} />
        ) : (
          <PixelCount value={glasses} of={goal} height={phone ? 'min(23vw, 96px)' : 'clamp(60px, 6vw, 84px)'} />
        )}
      </div>

      {closedText || full ? (
        <span className="font-sans-main text-sm font-bold text-ink-mute max-sm:text-center">{closedText ?? tr('All {n} glasses done', { n: goal })}</span>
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
