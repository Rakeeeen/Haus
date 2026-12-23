import React, { useRef } from 'react';
import { useSnowfall } from '@/ui/snow/useSnowfall';

/** Winter's pixel flakes, over the page's grain and behind everything on it. Hidden on pages you write on (global.css). */
export const Snow: React.FC<{ on: boolean }> = ({ on }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useSnowfall(ref, on);
  return <canvas ref={ref} aria-hidden className="snow" />;
};
