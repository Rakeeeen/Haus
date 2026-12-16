import React, { useRef } from 'react';
import { useWaterPool } from '@/shared/water/useWaterPool';

/**
 * Water's pool: the day's glasses as rings on the floor of a round basin of water. Each glass lands in the middle, its wave
 * runs out and pushes the older rings out to make room. After Maghrib the basin is night water with the moon on it, and the
 * rings stay as the day left them. Drawn on a canvas (shared/water/paintPool.ts); its size is the box's width.
 */
export const WaterPool: React.FC<{ glasses: number; goal: number; night: boolean; label: string; className?: string; style?: React.CSSProperties }> = ({
  glasses, goal, night, label, className = '', style,
}) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  useWaterPool(canvas, glasses, goal, night);
  return <canvas ref={canvas} role="img" aria-label={label} className={`block aspect-square text-ink ${className}`} style={style} />;
};
