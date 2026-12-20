import React from 'react';
import { Boil } from '@/ui/Sketch';
import { MOON_ICON } from '@/ui/sketchIcons.data';

/** A four-pointed glint, `r` long. */
const Star: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => (
  <path fill="currentColor" d={`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`} />
);

/** The sky over the bowl once water is closed: the new moon and a few stars. */
export const BowlSky: React.FC = () => (
  <g>
    <g transform="translate(96 -88) scale(.2) rotate(-18 500 500)"><Boil frames={MOON_ICON.frames} paused /></g>
    <Star x={340} y={14} r={20} />
    <Star x={712} y={-34} r={14} />
    <Star x={880} y={34} r={24} />
  </g>
);

/** The moon seen in the water: the same moon, turned over and squashed a little, placed by `transform` below the surface. */
export const MoonInWater: React.FC<{ transform: string }> = ({ transform }) => (
  <g transform={`${transform} translate(0 -1000) rotate(-18 500 500)`} opacity={0.9}>
    <Boil frames={MOON_ICON.frames} paused />
  </g>
);
