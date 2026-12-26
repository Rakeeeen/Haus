import React from 'react';
import type { Organ } from '@/domain/health/body';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { BOWL_ICON, CHEER_ICON, SLEEP_ICON, WALK_ICON, type SketchIcon } from '@/ui/sketchIcons.data';

const DRAWINGS: Record<Organ, { drawing: SketchIcon; crop?: string }> = {
  food: { drawing: CHEER_ICON }, sleep: { drawing: SLEEP_ICON }, move: { drawing: WALK_ICON }, water: { drawing: BOWL_ICON, crop: '60 136 875 875' },
};

/** Each organ's own drawing, in the hand of every Haus icon. */
export const OrganIcon: React.FC<{ organ: Organ; size?: number | string }> = ({ organ, size = '100%' }) => {
  const { drawing, crop } = DRAWINGS[organ];
  return (
    <span className="grid" style={{ width: size, height: size }}>
      <SketchSvg size={size} viewBox={crop}><Boil frames={drawing.frames} /></SketchSvg>
    </span>
  );
};
