/** Twice the largest the picture is shown (56 px), and then some for a dense screen. */
const SHOWN_SIZE = 192;

/** A Google account photo comes 96 px wide, soft on a dense screen: its address names the size, so ask for a bigger one. */
export const sharpPhoto = (url: string): string => url.replace(/=s96-c$/, `=s${SHOWN_SIZE}-c`);
