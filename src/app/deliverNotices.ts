import { claimRing } from '@/data/ringClaim';
import type { Notice } from '@/domain/notices';
import { ringsAsMoney } from '@/domain/rings';
import { noticeState, tell } from '@/lib/noticeStore';
import { playNotice } from '@/lib/sound';
import { bannerState, showSystemBanner } from '@/lib/systemNotify';

/** How long a Haus that isn't being looked at waits, so that the one that is gets to ring. */
const YIELD_MS = 4_000;

const inFront = () => !document.hidden && document.hasFocus();

/** Sounds once for what no other device has taken, and shows the computer's banners. */
async function ring(fresh: readonly Notice[]) {
  // A device that would say nothing anyway must not keep the others quiet.
  if (noticeState().muted && bannerState() !== 'on') return;
  if (!inFront()) await new Promise((done) => setTimeout(done, YIELD_MS));
  const taken = await Promise.all(fresh.map((n) => claimRing(n.key)));
  const mine = fresh.filter((_, i) => taken[i]);
  if (!mine.length) return;
  playNotice(ringsAsMoney(mine));
  mine.slice(0, 3).forEach((n) => showSystemBanner(n.title, n.body));
}

/** Keeps what is new (every device's bell lists it), and rings if this is the device to. */
export function deliver(notices: readonly Notice[]) {
  const fresh = tell(notices);
  if (fresh.length) void ring(fresh);
}
