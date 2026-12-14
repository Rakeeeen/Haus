import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';

/** The tariff the web app uses (src/constants/finance.json), so it is only ever changed in one place. */
const { instapayFee: tariff } = JSON.parse(
  readFileSync(fileURLToPath(new URL('../../../src/constants/finance.json', import.meta.url)), 'utf8'),
);

/** Mirrors src/domain/finance/fees.ts (a test keeps the two in step). */
export function instapayFee(amount) {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.round(Math.min(tariff.max, Math.max(tariff.min, amount * tariff.rate)) * 100) / 100;
}
