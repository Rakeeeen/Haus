import React, { useRef } from 'react';
import type { DayParts } from '@/ui/rain/rainWeather';
import { useRainfall } from '@/ui/rain/useRainfall';

/**
 * Rain over Home, behind everything on it: it lands on the cards, splashes, runs down to drip from their feet, and splashes
 * off the mouse. It takes no click. Hidden on pages you write on (global.css).
 */
export const Rain: React.FC<{ on: boolean; day: DayParts }> = ({ on, day }) => {
  const sky = useRef<HTMLDivElement>(null);
  useRainfall(sky, on, day);
  return <div ref={sky} aria-hidden className="rain" />;
};
