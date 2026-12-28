import { TIME_ICON } from '@/ui/sketchIcons.data';
import { BigCardHeader } from '@/features/home/components/BigCardTitle';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { ClockList } from '@/features/home/components/ClockList';
import { CLOCK_EMBLEMS } from '@/ui/clockEmblems';
import { PixelDigits } from '@/ui/PixelDigits';
import { useMediaQuery } from '@/ui/useElementHeight';
import { PixelWallClock } from '@/ui/PixelWallClock';
import { TimeVector } from '@/features/home/components/visuals';
import { clockLayout, clockRowsThatFit, HOME_TIME_ZONE, MAX_CLOCK_ROWS, type ClockParts, type WorldClockId } from '@/domain/clock';
import { byLang, tr } from '@/lib/i18n';

// Seven zones (Germany only for whoever it is given to), all the same size. Every clock keeps the same hands; what sets one apart is
// the pixel landmark on its face plus its name.
const WORLD_CLOCKS = {
  egypt:     { label: tr('Egypt'),     timeZone: HOME_TIME_ZONE },
  london:    { label: tr('London'),    timeZone: 'Europe/London' },
  dubai:     { label: tr('Dubai'),     timeZone: 'Asia/Dubai' },
  saudi:     { label: tr('Saudi'),     timeZone: 'Asia/Riyadh' },
  oman:      { label: tr('Oman'),      timeZone: 'Asia/Muscat' },
  australia: { label: tr('Australia'), timeZone: 'Australia/Sydney' },
  germany:   { label: tr('Germany'),   timeZone: 'Europe/Berlin' },
} as const;

type ClockId = keyof typeof WORLD_CLOCKS;

// The clocks' rows are `gap-y-5` apart. A row is only shown if, with it, at least this much room is left between the
// title row (its icon is top right, right above the stack) and the clocks: less than that and they look crowded.
const CLOCK_ROW_GAP_PX = 20;
const CLOCKS_CLEARANCE_PX = 56;

// Egypt's clock and its digits share one height, and both scale with the viewport.
const HOME_CLOCK_SIZE = 'clamp(72px, 7vw, 92px)';
const HOME_DIGITS_HEIGHT = 'clamp(56px, 5.4vw, 72px)';

/** Under the title: Egypt's clock and the others, side by side on a screen, one over the other on a phone. */
const MAIN_ROW = 'flex flex-wrap items-end justify-between gap-x-8 gap-y-8 mt-6 '
  + 'max-sm:flex-col max-sm:flex-nowrap max-sm:items-stretch max-sm:justify-start max-sm:flex-1 max-sm:gap-y-4 max-sm:mt-4';

const LabeledClock: React.FC<{ id: ClockId }> = ({ id }) => {
  const { label, timeZone } = WORLD_CLOCKS[id];
  return (
    <div className="w-full flex flex-col items-center gap-1.5">
      <PixelWallClock timeZone={timeZone} emblem={CLOCK_EMBLEMS[id]} width="100%" />
      <span className="font-mono-main text-[10px] sm:text-[10px] font-bold uppercase tracking-wider leading-none">{label}</span>
    </div>
  );
};

/**
 * How many rows the other clocks can stack in right now. At lg the open card's height follows the window, so a short window
 * leaves less room, and the clocks at the top of the stack move down beside the bottom row
 * one at a time (domain/clock.ts) instead of crowding the title row; below lg the card has its own fixed height.
 */
function useClockRows() {
  const body = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLDivElement>(null); // a clock that is always shown: its height is a row's
  const [rows, setRows] = useState(MAX_CLOCK_ROWS);

  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    const measure = () => {
      if (!window.matchMedia('(min-width: 1024px)').matches || !header.current) { setRows(MAX_CLOCK_ROWS); return; }
      const free = el.clientHeight - header.current.offsetHeight - CLOCKS_CLEARANCE_PX;
      setRows(clockRowsThatFit(free, probe.current?.offsetHeight ?? 0, CLOCK_ROW_GAP_PX));
    };
    measure();
    // The card's height changes with the window; a row's with the screen's width (the clocks scale with it).
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (probe.current) observer.observe(probe.current);
    return () => observer.disconnect();
  }, []);

  return { rows, body, header, probe };
}

/**
 * Time's open card. Same bottom-row layout as Water: the main reading
 * (Egypt's clock and its dotted digits) bottom-left, the rest bottom-right where Add Glass
 * sits. Wraps and right-aligns when the card is too narrow for both.
 */
export const TimeCardBody: React.FC<{ clock: ClockParts; /** Clocks for this viewer alone, beyond the usual five. */ extraClocks?: readonly WorldClockId[] }> = ({ clock, extraClocks = [] }) => {
  const { rows, body, header, probe } = useClockRows();
  const layout = clockLayout(rows, extraClocks);
  // A phone has no room for the stair of clocks beside Egypt's: they make a list under it, one to a line.
  const phone = useMediaQuery('(max-width: 639px)');
  const homeClock = phone ? '60px' : HOME_CLOCK_SIZE;
  const homeDigits = phone ? '46px' : HOME_DIGITS_HEIGHT;
  // min-h-0: the body must be able to be shorter than its content, or it could never tell that it doesn't fit.
  return (
    <div ref={body} className="flex-1 min-h-0 flex flex-col justify-between">
      <BigCardHeader ref={header} title={tr('TIME')} drawing={TIME_ICON} icon={(size) => <span className="block opacity-60"><TimeVector size={size} /></span>} />

      <div className={MAIN_ROW}>
        <div className="flex items-center max-sm:justify-center gap-4 sm:gap-5">
          <div className="shrink-0" style={{ width: homeClock }}>
            <PixelWallClock timeZone={WORLD_CLOCKS.egypt.timeZone} emblem={CLOCK_EMBLEMS.egypt} width="100%" />
          </div>
          <div className="flex items-end gap-2">
            <PixelDigits mm={clock.hour} ss={clock.minute} color="var(--silver-flat)" height={homeDigits} flush />
            <span className="font-mono-main text-[10px] font-bold leading-none pb-0.5">{byLang(clock.period, clock.period === 'PM' ? 'م' : 'ص')}</span>
          </div>
        </div>

        {phone ? (
          <ClockList clocks={layout.cells.map(({ id }) => ({ id, ...WORLD_CLOCKS[id] }))} />
        ) : (
          <div className="grid items-start gap-x-6 gap-y-5 sm:ms-auto" style={{ gridTemplateColumns: `repeat(${layout.columns}, auto)` }}>
            {layout.cells.map(({ id, col, row }) => (
              <div key={id} ref={id === 'australia' ? probe : undefined} className="w-[clamp(54px,5.6vw,76px)] opacity-55" style={{ gridColumn: col, gridRow: row }}>
                <LabeledClock id={id} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
