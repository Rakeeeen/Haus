import React, { useRef } from 'react';
import { useSnowfall } from '@/ui/snow/useSnowfall';

/**
 * Winter's pixel snow: the flakes over the page's grain, behind everything on it, and the pile they make over everything,
 * no higher than half of the element marked `data-snow-limit` (today's date on Home). Neither takes a click. Hidden on
 * pages you write on (global.css).
 */
export const Snow: React.FC<{ on: boolean }> = ({ on }) => {
  const air = useRef<HTMLCanvasElement>(null);
  const ground = useRef<HTMLCanvasElement>(null);
  useSnowfall(air, ground, on);
  return (
    <>
      <canvas ref={air} aria-hidden className="snow" />
      <canvas ref={ground} aria-hidden className="snow snow-ground" />
    </>
  );
};
