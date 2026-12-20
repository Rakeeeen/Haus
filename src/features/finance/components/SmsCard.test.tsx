// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EMPTY_BANKS, EMPTY_BUCKETS } from '@/domain/finance/defaults';
import { previewSms } from '@/domain/finance/smsInbox';
import { SmsCard } from '@/features/finance/components/SmsCard';

afterEach(cleanup);

// A card payment that says what is left (the made-up wording of domain/finance/bankSms.test.ts).
const item = { id: 'm1', text: 'Thank you for using BM card ****1111 now Debited by EGP 144.80 at FAWRY-BILL on 12/12 ,available now EGP 355.20 for more info call 19888' };

describe('a bank message being booked', () => {
  it('keeps the figures it was confirmed with, though the balance has already moved', async () => {
    window.matchMedia = vi.fn(() => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
    const before = { ...EMPTY_BANKS, bm: 500 };
    const after = { ...EMPTY_BANKS, bm: 355.2 };
    let finish = () => {};
    const onConfirm = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    const card = (banks: typeof before) => (
      <SmsCard preview={previewSms(item, banks, [])} banks={banks} buckets={EMPTY_BUCKETS} bucketList={[]} privacyMode={false}
        onConfirm={onConfirm} onEdit={() => {}} onDismiss={() => {}} />
    );
    const view = render(card(before));
    expect(previewSms(item, before, []).read).not.toBeNull();
    const said = () => screen.queryAllByRole('status').map((n) => n.textContent);
    const asked = said();

    await act(async () => { screen.getByRole('button', { name: 'Confirm' }).click(); });
    // The books are written: the balance drops while the card is still on screen.
    view.rerender(card(after));
    expect(said()).toEqual(asked);
    await act(async () => { finish(); });
    expect(said()).toEqual(asked);
  });
});
