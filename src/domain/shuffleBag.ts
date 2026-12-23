/**
 * A shuffled pile of `count` things, drawn one at a time: each comes out once before any comes out again, and after the last
 * the pile is shuffled afresh (never starting with the one just drawn). `current` is what is out now, `remaining` what is left.
 */
export interface Bag {
  remaining: number[];
  current: number;
}

const shuffled = (n: number, random: () => number): number[] => {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
};

/** The next one: from the pile, reshuffling it first when it has run out. `null` starts a new pile. */
export function drawFrom(bag: Bag | null, count: number, random: () => number = Math.random): Bag {
  let remaining = bag?.remaining ?? [];
  if (remaining.length === 0) {
    remaining = shuffled(count, random);
    // The same one twice in a row, across a reshuffle, would look like nothing changed.
    if (bag && remaining.length > 1 && remaining[0] === bag.current) [remaining[0], remaining[remaining.length - 1]] = [remaining[remaining.length - 1], remaining[0]];
  }
  const [current, ...rest] = remaining;
  return { remaining: rest, current };
}

/** A pile read back from storage, or null if it can't be used for `count` things (a shorter list, a damaged value). */
export function validBag(value: unknown, count: number): Bag | null {
  const bag = value as Partial<Bag> | null;
  const ok = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < count;
  return bag && ok(bag.current) && Array.isArray(bag.remaining) && bag.remaining.every(ok) ? (bag as Bag) : null;
}
