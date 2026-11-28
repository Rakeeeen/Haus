import { describe, expect, it } from 'vitest';
import { blockMarkLook, faceSlice } from '@/domain/work/blockMark';
import type { BlockState } from '@/domain/work/blocks';

const at = (hour: number, minute = 0) => new Date(2026, 10, 29, hour, minute).toISOString();
/** 10 AM to 6 PM. */
const block = { id: '1', title: 'Rakeeen', start: at(10), end: at(18) };
const look = (state: BlockState, open = true, progress?: number) => blockMarkLook({ name: 'Rakeeen', block, state, progress }, open);

describe('blockMarkLook', () => {
  it('marks the block on a twelve-hour face, from its start to its end', () => {
    expect(look('upcoming')).toMatchObject({ startDeg: 300, spanDeg: 240, goneDeg: 0, handDeg: 300 });
  });

  it('points its hand at the time now while the block runs, as an hour hand does', () => {
    // A quarter of the way through is 12 noon: the hand is at twelve.
    expect(look('now', true, 0.25)).toMatchObject({ tone: 'now', running: true, goneDeg: 60, handDeg: 360, words: 'Running now · Rakeeen, 10 AM – 6 PM · 6 h left' });
    // 2 PM.
    expect(look('now', true, 0.5).handDeg % 360).toBe(60);
  });

  it('stops at the end once passed, red while the task is open', () => {
    expect(look('past')).toMatchObject({ tone: 'missed', running: false, handDeg: 540 });
    expect(look('past', false).tone).toBe('quiet');
    expect(look('now', false, 0.5)).toMatchObject({ tone: 'upcoming', running: false, goneDeg: 0 });
  });

  it('fills the whole face for twelve hours or more', () => {
    expect(blockMarkLook({ name: 'a', block: { ...block, end: at(23) }, state: 'upcoming' }, true).spanDeg).toBe(360);
  });

  it('says when the block left the calendar', () => {
    expect(blockMarkLook({ name: 'Rakeeen', block: null, state: 'off' }, true)).toMatchObject({ tone: 'quiet', spanDeg: 0, words: 'Rakeeen is no longer in the calendar' });
  });
});

describe('faceSlice', () => {
  it('draws clockwise from where it is told', () => {
    expect(faceSlice(0, 0, 300)).toBe('');
    expect(faceSlice(0, 90, 300)).toBe('M500 500 L500 200 A300 300 0 0 1 800 500 Z');
    expect(faceSlice(90, 270, 300)).toBe('M500 500 L800 500 A300 300 0 1 1 500 200 Z');
  });
});
