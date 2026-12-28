/** Folding away for a grown card, and coming back: one long eased curve, with no spring's bounce in it. */
export const FOLD = { duration: 0.6, ease: [0.32, 0.72, 0, 1] as const };
/** Coming back, each strip further from the open card sets off this much later (s). */
export const TURN_S = 0.045;
/**
 * A change of cards: the one closing, the one opening and the page's scroll share this curve exactly, and nothing runs past
 * where it is going. A spring did (19px over a card's worth of travel), and with the scroll on a time of its own the new
 * card shot past its place and came back, which read as a catch.
 */
export const SWAP = { duration: 0.45, ease: [0.32, 0.72, 0, 1] as const };
