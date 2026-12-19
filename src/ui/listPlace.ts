/** The room a list needs under its field before it gives up on opening downwards: about three of its lines. */
const ROOM_MIN = 150;
const GAP = 4;
/** Kept clear of the window's edge. */
const EDGE = 8;

/**
 * Where a floating list goes. It opens **below** its field and is only as tall as the room there, scrolling inside itself;
 * it opens above only when there is hardly any room below and more above.
 */
export function listPlace(field: { top: number; bottom: number }, contentHeight: number, windowHeight: number, maxHeight: number): { top: number; maxHeight: number } {
  const want = Math.min(contentHeight, maxHeight);
  const roomBelow = windowHeight - field.bottom - GAP - EDGE;
  const roomAbove = field.top - GAP - EDGE;
  const below = want <= roomBelow || roomBelow >= ROOM_MIN || roomBelow >= roomAbove;
  const height = Math.min(maxHeight, below ? roomBelow : roomAbove);
  return { top: below ? field.bottom + GAP : field.top - GAP - Math.min(want, height), maxHeight: height };
}
