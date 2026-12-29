/** A change of cards or a fold: how long it takes, on what curve, after what wait (s). The strips and the page's slide share it. */
export interface Glide { duration: number; ease: [number, number, number, number]; delay?: number }

/**
 * The curve of every move here: a quick start and a long settle, with no spring's bounce in it. It is cubic-bezier(.32,.72,0,1)
 * cut where it stands a pixel short of its place (three quarters of the way through): the whole of it crept that last pixel
 * for a fifth of a second, and a grown card seemed to hang before it finished.
 */
const EASE: Glide['ease'] = [0.386, 0.657, 0.073, 0.95];

/** Folding away for a grown card, and coming back. */
export const FOLD: Glide = { duration: 0.45, ease: EASE };
/** Coming back, each strip further below the open card sets off this much later (s). */
const TURN_S = 0.045;
/** Coming back, when the page's slide sets off, and with it every strip above the open card (the one `openAt`). */
export const pageWait = (openAt: number): number => (TURN_S * (openAt + 1)) / 2;
/**
 * When the strip at `index` sets off. Above the open card they go with the page, on one curve: the card is carried down by
 * them and up by the page, and only together do those add up to one straight move to its place.
 */
export const stripWait = (index: number, openAt: number): number => (index < openAt ? pageWait(openAt) : (index - openAt) * TURN_S);
/**
 * A change of cards: the one closing, the one opening and the page's scroll share this curve exactly, and nothing runs past
 * where it is going. A spring did (19px over a card's worth of travel), and with the scroll on a time of its own the new
 * card shot past its place and came back, which read as a catch.
 */
export const SWAP: Glide = { duration: 0.34, ease: EASE };
