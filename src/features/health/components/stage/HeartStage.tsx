import React from 'react';
import { dayFill, ORGANS, type Organ } from '@/domain/health/body';
import { BeatingHeart } from '@/shared/health/BeatingHeart';
import { HEART, percentOf, STAGE, VESSELS } from '@/features/health/components/stage/geometry';
import { OrganIcon } from '@/shared/health/OrganIcon';
import { OrganNode, type OrganReading } from '@/features/health/components/stage/OrganNode';
import { Vessels } from '@/shared/health/Vessels';
import { usePump } from '@/shared/health/usePump';
import { ListRow } from '@/ui/ListRow';
import { tr } from '@/lib/i18n';

const RIGHT: readonly Organ[] = ['food', 'move'];
/** The picture's box: a square of four under the heart on a phone; on a screen the drawing, as large as fits. */
const PICTURE = [
  'relative w-full mx-auto grid grid-cols-2 gap-x-2 gap-y-6 justify-items-center',
  'md:block md:aspect-[1100/620] md:w-[clamp(640px,calc((100dvh-405px)*1100/530),80cqw)] md:-mt-[3cqw] md:-mb-[2cqw]',
  'md:[container-type:inline-size] md:[--disc:clamp(92px,10.5cqw,128px)]',
].join(' ');

/** Where an organ's disc is centred: where its vessel starts, measured from the side it is on. */
const placeOf = (organ: Organ): React.CSSProperties => {
  const [x, y] = VESSELS[organ][0];
  const across = RIGHT.includes(organ) ? x : STAGE.width - x;
  return { '--x': `${(across / STAGE.width) * 100}%`, '--y': `${(y / STAGE.height) * 100}%` } as React.CSSProperties;
};

/**
 * His body as one picture: the heart beating in his rhythm and filled by the day, and food, sleep, movement and water each
 * running into it by its own vessel, as far as its share is met; each is a quarter of the heart. On a phone the four stand
 * in a square under the heart.
 */
export const HeartStage = React.memo<{
  rates: number[]; tip: string; shares: Record<Organ, number>; readings: Record<Organ, OrganReading>; chosen: Organ | 'body' | 'advisor';
  onChoose: (organ: Organ | 'body') => void;
}>(({ rates, tip, shares, readings, chosen, onChoose }) => {
  const box = usePump<HTMLElement>(rates);
  const fill = dayFill(shares);
  const heart = { '--w': `${(HEART.size / STAGE.width) * 100}%`, '--x': percentOf([HEART.x, HEART.y]).left, '--y': percentOf([HEART.x, HEART.y]).top } as React.CSSProperties;
  return (
    <section ref={box} className="flex flex-col items-center gap-2">
      {/* As large as the window lets it be with the pulse under it still in sight; the canvas's empty top and foot are
          drawn over the gaps (cqw of the box around). */}
      <div className="w-full md:[container-type:inline-size]">
      <div className={PICTURE}>
        <Vessels canvas={STAGE} vessels={ORGANS.map((organ) => ({ key: organ, curve: VESSELS[organ], share: shares[organ] }))} className="hidden md:block" />
        <ListRow onClick={() => onChoose('body')} aria-label={tr('Your body')} data-tip={tip}
          className="col-span-2 !p-0 !rounded-none !bg-transparent max-w-[320px] aspect-square md:!absolute md:max-w-none md:!w-[var(--w)] md:left-[var(--x)] md:top-[var(--y)]" style={heart}>
          <BeatingHeart fill={fill} label={tr('Your heart, {n}% of the day met', { n: Math.round(fill * 100) })} />
        </ListRow>
        {ORGANS.map((organ) => (
          <OrganNode key={organ} {...readings[organ]} share={shares[organ]} chosen={organ === chosen} side={RIGHT.includes(organ) ? 'right' : 'left'}
            place={placeOf(organ)} icon={<OrganIcon organ={organ} />} onChoose={() => onChoose(organ)} />
        ))}
      </div>
      </div>
    </section>
  );
});
HeartStage.displayName = 'HeartStage';
