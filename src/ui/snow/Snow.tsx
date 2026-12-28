import React, { useRef } from 'react';
import { useSnowfall } from '@/ui/snow/useSnowfall';

/**
 * Winter's pixel snow: flakes falling over the page's grain, behind everything on it, and nothing left lying. It takes no
 * click. Hidden on pages you write on (global.css).
 */
export const Snow: React.FC<{ on: boolean }> = ({ on }) => {
  const sky = useRef<HTMLCanvasElement>(null);
  useSnowfall(sky, on);
  return <canvas ref={sky} aria-hidden className="snow" />;
};
