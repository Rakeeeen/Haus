import React from 'react';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { TIME_ICON } from '@/ui/sketchIcons.data';
import { blockMarkLook, faceSlice } from '@/domain/work/blockMark';
import type { BlockPlace } from '@/domain/work/blocks';

const TONE = { now: 'text-[var(--sepia-mark)]', upcoming: 'text-ink-mute', missed: 'text-rust/80', quiet: 'text-ink-faint' } as const;
/** How far the block's slice reaches on the clock's 1000-unit face: inside its rim. */
const SLICE_RADIUS = 270;
/** The alarm clock's face sits this far below the middle of its canvas. */
const FACE_DROP = 45;
/** The hand eases to its new place when the minute turns. */
const turned = (deg: number): React.CSSProperties => ({ transform: `rotate(${deg}deg)`, transformOrigin: `500px ${500 + FACE_DROP}px`, transition: 'transform 1s ease-in-out' });

/**
 * A task's block as one small hand-drawn clock at the end of its row, read like any twelve-hour clock: the tinted part of
 * the face is the block's hours (10 to 6, say). While the block runs the clock is purple and its line boils, the part gone
 * by fills in, and the hand points at the time now. Before it the hand waits at the start; after it, it rests at the end
 * (red while the task is still open). The words are in its tooltip. Without a place it only keeps the room.
 */
export const BlockMark: React.FC<{ place: BlockPlace | null; open: boolean }> = ({ place, open }) => {
  if (!place) return <span aria-hidden className="shrink-0 w-5 h-5" />;
  const { tone, running, startDeg, spanDeg, goneDeg, handDeg, words } = blockMarkLook(place, open);
  return (
    <span role="img" aria-label={words} data-tip={words} data-state={tone} className={`shrink-0 inline-flex w-5 h-5 items-center justify-center ${TONE[tone]}`}>
      <SketchSvg size={20}>
        <Boil frames={TIME_ICON.frames} paused={!running} />
        <g transform={`translate(0 ${FACE_DROP})`}>
          <path d={faceSlice(startDeg, spanDeg, SLICE_RADIUS)} fill="currentColor" opacity={0.3} />
          {running && <path d={faceSlice(startDeg, goneDeg, SLICE_RADIUS)} fill="currentColor" opacity={0.45} />}
        </g>
        {spanDeg > 0 && <g style={turned(handDeg)}><Boil frames={TIME_ICON.parts.hour} paused={!running} /></g>}
      </SketchSvg>
    </span>
  );
};
