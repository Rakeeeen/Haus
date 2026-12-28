import type { Notice } from '@/domain/notices';
import { tell } from '@/lib/noticeStore';
import { playNotice } from '@/lib/sound';
import { showSystemBanner } from '@/lib/systemNotify';

/** Keeps what is new, sounds once for the lot, and shows the computer's banners. */
export function deliver(notices: readonly Notice[]) {
  const fresh = tell(notices);
  if (!fresh.length) return;
  playNotice();
  fresh.slice(0, 3).forEach((n) => showSystemBanner(n.title, n.body));
}
