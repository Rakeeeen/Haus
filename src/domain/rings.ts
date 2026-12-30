import type { NoticeKind } from '@/domain/notices';

export type RingSound = 'money' | 'focus' | 'plain';

/** Money and subscriptions sound as the piano, the focus timer as a clock's ding-dong, everything else as the guitar
 * (SPEC 11.2). News arriving together sounds once, as the first of those it holds. */
export const ringSound = (notices: readonly { kind: NoticeKind }[]): RingSound =>
  notices.some((n) => n.kind === 'money' || n.kind === 'subscriptions') ? 'money' : notices.some((n) => n.kind === 'focus') ? 'focus' : 'plain';

/**
 * Which device sounds for a thing that happened: the first to ask for it, so the same notice never rings on the Mac and
 * then on the phone (SPEC 11.7). Every device still lists it in its bell.
 */
export type Rings = Record<string, { by: string; at: number }>;

const KEPT_MS = 2 * 24 * 3600_000;
/** Water reminders are worded per device and per moment: within this long of one, another is the same one. */
const WATER_SAME_MS = 20 * 60_000;

/** The claims with `key` taken by `device`, or null when another already has it. */
export function takeRing(rings: Rings, key: string, device: string, now: number = Date.now()): Rings | null {
  const kind = key.split(':')[0];
  const isWater = kind === 'water' || kind === 'water-nag';
  const claim = isWater ? kind : key;
  const held = rings[claim];
  if (held && held.by !== device && (!isWater || now - held.at < WATER_SAME_MS)) return null;
  const kept = Object.fromEntries(Object.entries(rings).filter(([, ring]) => now - ring.at < KEPT_MS));
  return { ...kept, [claim]: { by: device, at: now } };
}
