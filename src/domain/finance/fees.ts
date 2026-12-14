import finance from '@/constants/finance.json';

const { rate, min, max } = finance.instapayFee;

/**
 * What InstaPay charges to send `amount`: 0.1% of it, at least 0.50 and at most 20 EGP. Receiving costs nothing.
 * The tariff is in `constants/finance.json`, which the Discord / Slack bot reads too.
 */
export function instapayFee(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.round(Math.min(max, Math.max(min, amount * rate)) * 100) / 100;
}
