/** How long one beat of a light device's clock hand lasts: eight a second, as a mechanical watch ticks. */
const BEAT_MS = 125;

/** A turning hand moves on every frame the screen shows; running light it beats instead, and costs a quarter as much. */
export const handEasing = (turnMs: number, light: boolean): string => (light ? `steps(${Math.round(turnMs / BEAT_MS)})` : 'linear');
