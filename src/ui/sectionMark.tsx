import React from 'react';
import { Boil, SketchSvg } from '@/ui/Sketch';
import type { SketchIcon } from '@/ui/sketchIcons.data';

/**
 * A section's own drawing, small and still: the mark that stands for it wherever it is only named (a tab). `crop` is the
 * square of the 1000 canvas to show, for a drawing that doesn't sit in the middle of it.
 */
export function sectionMark(drawing: SketchIcon, crop?: string): React.FC<{ size?: number }> {
  const Mark: React.FC<{ size?: number }> = ({ size = 20 }) => (
    <span className="grid" style={{ width: size, height: size }}>
      <SketchSvg size={size} viewBox={crop}>
        <Boil frames={drawing.frames} paused />
        {Object.entries(drawing.parts).map(([name, frames]) => <Boil key={name} frames={frames} paused />)}
      </SketchSvg>
    </span>
  );
  return Mark;
}
