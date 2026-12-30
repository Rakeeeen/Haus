import React from 'react';
import type { Organ } from '@/domain/health/body';
import { BigCardHeader } from '@/features/home/components/BigCardTitle';
import { CardFoot } from '@/features/home/components/CardFoot';
import { layoutFor, ROW } from '@/features/home/components/healthLayout';
import { HealthVector } from '@/features/home/components/visuals';
import type { HomeHealth } from '@/features/home/useHomeHealth';
import { BeatingHeart } from '@/shared/health/BeatingHeart';
import { OrganDisc } from '@/shared/health/OrganDisc';
import { OrganIcon } from '@/shared/health/OrganIcon';
import { usePump } from '@/shared/health/usePump';
import { Vessels } from '@/shared/health/Vessels';
import { HEALTH_ICON } from '@/ui/sketchIcons.data';
import { useMediaQuery } from '@/ui/useElementHeight';
import { tr } from '@/lib/i18n';

const NAMES: Record<Organ, () => string> = { food: () => tr('Food'), sleep: () => tr('Sleep'), move: () => tr('Movement'), water: () => tr('Water') };
const percent = (value: number, of: number): string => `${(value / of) * 100}%`;

/**
 * The big card's body for Health: his heart beating at its foot's right, and one vessel that runs along the foot through
 * the four, ringed with how much of the day each has met, and into the heart. No figures: the heart tells them under the
 * pointer, and they are on its page.
 */
export const HealthCardBody: React.FC<HomeHealth> = ({ rates, tip, fill, shares }) => {
  const box = usePump<HTMLDivElement>(rates);
  const phone = useMediaQuery('(max-width: 639px)');
  const { canvas, heart, discs, line } = layoutFor(phone);
  return (
    <div className="flex-1 flex flex-col gap-4">
      <BigCardHeader title={tr('HEALTH')} drawing={HEALTH_ICON} icon={(size) => <HealthVector size={size} />} />
      <div className="mt-auto max-sm:mb-auto">
        {/* Laid out left to right in both languages: the heart's side and the vessels' ends are places on the drawing. */}
        <div ref={box} dir="ltr" className="relative w-full" style={{ aspectRatio: `${canvas.width} / ${canvas.height}` }}>
          <Vessels canvas={canvas} vessels={line.map(({ organ, curve, drops }) => ({ key: organ, curve, drops, share: shares[organ] }))} />
          <div data-tip={tip} className="absolute aspect-square" style={{ left: percent(heart.x, canvas.width), top: percent(heart.y, canvas.height), width: percent(heart.size, canvas.width) }}>
            <BeatingHeart fill={fill} label={tr('Your heart, {n}% of the day met', { n: Math.round(fill * 100) })} />
          </div>
          {ROW.map((organ) => (
            <span key={organ} role="img" aria-label={NAMES[organ]()} className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: percent(discs[organ][0], canvas.width), top: percent(discs[organ][1], canvas.height) }}>
              <OrganDisc share={shares[organ]} className="w-[clamp(44px,5.4vw,80px)] h-[clamp(44px,5.4vw,80px)]"><OrganIcon organ={organ} /></OrganDisc>
            </span>
          ))}
        </div>
      </div>
      <CardFoot label={tr('Open Health')} />
    </div>
  );
};
